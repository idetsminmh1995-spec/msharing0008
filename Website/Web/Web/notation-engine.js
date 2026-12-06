// dist/diagnostics.js
function diagnosticCategory(code) {
  if (code.startsWith("UNSUPPORTED_") || code.startsWith("EXPORT_UNSUPPORTED_"))
    return "unsupported";
  if (code.includes("LIMIT") || code.includes("TRUNCATED"))
    return "limit";
  if (code.startsWith("GEOMETRY_"))
    return "geometry";
  if (code.startsWith("MIDI_"))
    return "invalid";
  if (code.startsWith("INVALID_") || code.startsWith("MALFORMED_") || code.startsWith("MISSING_") || code.startsWith("EMPTY_") || code.startsWith("DUPLICATE_"))
    return "invalid";
  return "other";
}
function summarizeDiagnostics(diagnostics) {
  const byCode = {};
  const byCategory = { unsupported: 0, invalid: 0, limit: 0, geometry: 0, other: 0 };
  let errors = 0;
  let warnings = 0;
  let sourceLocated = 0;
  for (const diagnostic2 of diagnostics) {
    if (diagnostic2.severity === "error")
      errors += 1;
    else
      warnings += 1;
    if (diagnostic2.line !== void 0 || diagnostic2.column !== void 0)
      sourceLocated += 1;
    byCode[diagnostic2.code] = (byCode[diagnostic2.code] ?? 0) + 1;
    const category = diagnosticCategory(diagnostic2.code);
    byCategory[category] += 1;
  }
  return {
    total: diagnostics.length,
    errors,
    warnings,
    sourceLocated,
    truncated: diagnostics.some(({ code }) => code.endsWith("_TRUNCATED") || code === "MUSICXML_DIAGNOSTICS_TRUNCATED"),
    byCode,
    byCategory
  };
}

// dist/music/chords.js
var MUSICXML_CHORD_QUALITIES = [
  "none",
  "major",
  "minor",
  "augmented",
  "diminished",
  "dominant",
  "major-seventh",
  "minor-seventh",
  "diminished-seventh",
  "augmented-seventh",
  "half-diminished",
  "major-minor",
  "major-sixth",
  "minor-sixth",
  "dominant-ninth",
  "major-ninth",
  "minor-ninth",
  "dominant-11th",
  "major-11th",
  "minor-11th",
  "dominant-13th",
  "major-13th",
  "minor-13th",
  "suspended-second",
  "suspended-fourth",
  "power",
  "pedal",
  "Tristan",
  "Italian",
  "French",
  "German",
  "Neapolitan",
  "other"
];
var ALIASES = {
  M: "major",
  maj: "major",
  m: "minor",
  min: "minor",
  aug: "augmented",
  dim: "diminished",
  dom: "dominant",
  "7": "dominant",
  "maj7": "major-seventh",
  \u03947: "major-seventh",
  "m7": "minor-seventh",
  "dim7": "diminished-seventh",
  \u00F8: "half-diminished",
  "+7": "augmented-seventh",
  sus2: "suspended-second",
  sus4: "suspended-fourth",
  "5": "power"
};
var LABELS = {
  none: "",
  major: "",
  minor: "m",
  augmented: "+",
  diminished: "\xB0",
  dominant: "7",
  "major-seventh": "\u03947",
  "minor-seventh": "m7",
  "diminished-seventh": "\xB07",
  "augmented-seventh": "+7",
  "half-diminished": "\xF87",
  "major-minor": "m\u03947",
  "major-sixth": "6",
  "minor-sixth": "m6",
  "dominant-ninth": "9",
  "major-ninth": "\u03949",
  "minor-ninth": "m9",
  "dominant-11th": "11",
  "major-11th": "\u039411",
  "minor-11th": "m11",
  "dominant-13th": "13",
  "major-13th": "\u039413",
  "minor-13th": "m13",
  "suspended-second": "sus2",
  "suspended-fourth": "sus4",
  power: "5",
  pedal: "pedal",
  Tristan: "Tristan",
  Italian: "It+6",
  French: "Fr+6",
  German: "Ger+6",
  Neapolitan: "N",
  other: ""
};
function resolveChordQuality(value) {
  const input = value.trim();
  const canonical = MUSICXML_CHORD_QUALITIES.includes(input) ? input : ALIASES[input];
  return { input, canonical, label: canonical === void 0 ? input : LABELS[canonical], supported: canonical !== void 0 };
}
function chordSymbolLabel(symbol) {
  const quality = resolveChordQuality(symbol.quality);
  const root = `${symbol.root.step}${alterationLabel(symbol.root.alter)}`;
  const degrees = (symbol.alterations ?? []).map((degree) => {
    const alteration = alterationLabel(degree.alter);
    if (degree.type === "subtract")
      return `no${degree.degree}`;
    if (degree.type === "add")
      return `add${alteration}${degree.degree}`;
    return `${alteration}${degree.degree}`;
  }).join("");
  const bass = symbol.bass === void 0 ? "" : `/${symbol.bass.step}${alterationLabel(symbol.bass.alter)}`;
  return `${root}${quality.label}${degrees}${bass}`;
}
function alterationLabel(value) {
  if (value === 1)
    return "\u266F";
  if (value === -1)
    return "\u266D";
  if (value === 2)
    return "\u{1D12A}";
  if (value === -2)
    return "\u{1D12B}";
  return "";
}

// dist/music/primitives.js
function duration(numerator, denominator) {
  if (!Number.isInteger(numerator) || numerator <= 0) {
    throw new RangeError("Duration numerator must be a positive integer");
  }
  if (!Number.isInteger(denominator) || denominator <= 0) {
    throw new RangeError("Duration denominator must be a positive integer");
  }
  const divisor = greatestCommonDivisor(numerator, denominator);
  return Object.freeze({
    numerator: numerator / divisor,
    denominator: denominator / divisor
  });
}
function greatestCommonDivisor(left, right) {
  let a = Math.abs(left);
  let b = Math.abs(right);
  while (b !== 0) {
    const remainder = a % b;
    a = b;
    b = remainder;
  }
  return a || 1;
}
function durationValue(value) {
  return value.numerator / value.denominator;
}
function timingPosition(numerator, denominator) {
  if (!Number.isInteger(numerator) || numerator < 0) {
    throw new RangeError("Timing position numerator must be a non-negative integer");
  }
  if (!Number.isInteger(denominator) || denominator <= 0) {
    throw new RangeError("Timing position denominator must be a positive integer");
  }
  const divisor = greatestCommonDivisor(numerator, denominator);
  return Object.freeze({ numerator: numerator / divisor, denominator: denominator / divisor });
}
function timingPositionValue(value) {
  return value.numerator / value.denominator;
}
function effectiveTimingDuration(value, tuplet) {
  const actual = tuplet?.actual ?? 1;
  const normal = tuplet?.normal ?? 1;
  if (!Number.isInteger(actual) || actual <= 0 || !Number.isInteger(normal) || normal <= 0) {
    throw new RangeError("Tuplet ratio must contain positive integers");
  }
  return timingPosition(value.numerator * normal, value.denominator * actual);
}
function addTimingPositions(left, right) {
  return timingPosition(left.numerator * right.denominator + right.numerator * left.denominator, left.denominator * right.denominator);
}
function subtractTimingPositions(left, right) {
  const numerator = left.numerator * right.denominator - right.numerator * left.denominator;
  return numerator < 0 ? null : timingPosition(numerator, left.denominator * right.denominator);
}
function compareTimingPositions(left, right) {
  return Math.sign(left.numerator * right.denominator - right.numerator * left.denominator);
}

// dist/document/model.js
var instrumentFamilies = /* @__PURE__ */ new Set(["keyboard", "percussion", "plucked", "strings", "woodwind", "brass", "voice", "other"]);
var instrumentConventions = /* @__PURE__ */ new Set(["violin", "viola", "cello", "double-bass", "orchestral-strings"]);
var supportedStringTechniques = /* @__PURE__ */ new Set(["up-bow", "down-bow", "natural-harmonic", "snap-pizzicato", "open-string"]);
function createScore(options = {}) {
  const meter = options.meter ?? { beats: 4, beatUnit: 4 };
  const clef = options.clef ?? { sign: "G", line: 2 };
  const keySignature = options.keySignature ?? { fifths: 0, mode: "major" };
  const measure = {
    id: "measure-1",
    number: 1,
    meter,
    clef,
    keySignature,
    voices: [{ id: "voice-1", events: [] }]
  };
  const staff = {
    id: "staff-1",
    name: options.partName ?? "Staff 1",
    measures: [measure]
  };
  const part = {
    id: "part-1",
    name: options.partName ?? "Part 1",
    staves: [staff]
  };
  return {
    schemaVersion: 1,
    id: options.id ?? "score-1",
    title: options.title ?? "Untitled score",
    parts: [part]
  };
}
function validateScore(document) {
  const diagnostics = [];
  const ids = /* @__PURE__ */ new Set();
  if (document.schemaVersion !== 1) {
    diagnostics.push({
      severity: "error",
      code: "UNSUPPORTED_SCHEMA_VERSION",
      message: `Unsupported score schema version: ${String(document.schemaVersion)}`
    });
  }
  if (document.id.trim().length === 0) {
    diagnostics.push({ severity: "error", code: "EMPTY_SCORE_ID", message: "Score id must not be empty" });
  }
  if (document.title.trim().length === 0) {
    diagnostics.push({ severity: "warning", code: "EMPTY_SCORE_TITLE", message: "Score title is empty" });
  }
  if (document.parts.length === 0) {
    diagnostics.push({ severity: "error", code: "SCORE_WITHOUT_PART", message: "Score must contain at least one part" });
  }
  for (const part of document.parts) {
    checkUniqueId(part.id, "part", ids, diagnostics);
    const instrumentDeclarationIds = /* @__PURE__ */ new Set();
    for (const declaration of part.instrumentDeclarations ?? []) {
      if (declaration.id.trim().length === 0)
        diagnostics.push({ severity: "error", code: "EMPTY_SCORE_INSTRUMENT_ID", message: `Part ${part.id} has an empty score-instrument id` });
      else if (instrumentDeclarationIds.has(declaration.id))
        diagnostics.push({ severity: "error", code: "DUPLICATE_SCORE_INSTRUMENT_ID", message: `Part ${part.id} repeats score-instrument id ${declaration.id}` });
      instrumentDeclarationIds.add(declaration.id);
      if (declaration.name.trim().length === 0)
        diagnostics.push({ severity: "error", code: "EMPTY_SCORE_INSTRUMENT_NAME", message: `Score-instrument ${declaration.id} name must not be empty` });
    }
    if (part.instrument !== void 0) {
      if (part.instrument.name.trim().length === 0)
        diagnostics.push({ severity: "error", code: "EMPTY_INSTRUMENT_NAME", message: `Part ${part.id} instrument name must not be empty` });
      if (!instrumentFamilies.has(part.instrument.family)) {
        diagnostics.push({ severity: "error", code: "UNSUPPORTED_INSTRUMENT_FAMILY", message: `Part ${part.id} instrument family is unsupported` });
      }
      if (part.instrument.convention !== void 0 && !instrumentConventions.has(part.instrument.convention)) {
        diagnostics.push({ severity: "error", code: "UNSUPPORTED_INSTRUMENT_CONVENTION", message: `Part ${part.id} instrument convention is unsupported` });
      }
      if (part.instrument.range !== void 0) {
        validatePitch(part.instrument.range.lowest, `${part.id}-instrument-range-lowest`, diagnostics);
        validatePitch(part.instrument.range.highest, `${part.id}-instrument-range-highest`, diagnostics);
        if (isValidPitch(part.instrument.range.lowest) && isValidPitch(part.instrument.range.highest) && pitchMidi(part.instrument.range.lowest) > pitchMidi(part.instrument.range.highest)) {
          diagnostics.push({ severity: "error", code: "INVALID_INSTRUMENT_RANGE", message: `Part ${part.id} instrument range lowest pitch must not exceed highest pitch` });
        }
      }
      if (part.instrument.transposition !== void 0 && (!Number.isInteger(part.instrument.transposition.chromaticSemitones) || !Number.isInteger(part.instrument.transposition.diatonicSteps) || part.instrument.transposition.octaveChange !== void 0 && !Number.isInteger(part.instrument.transposition.octaveChange))) {
        diagnostics.push({ severity: "error", code: "INVALID_INSTRUMENT_TRANSPOSITION", message: `Part ${part.id} instrument transposition must use integer chromatic, diatonic, and octave intervals` });
      }
      validateInstrumentRange(part, diagnostics);
    }
    if (part.staves.length === 0) {
      diagnostics.push({
        severity: "error",
        code: "PART_WITHOUT_STAFF",
        message: `Part ${part.id} must contain at least one staff`
      });
    }
    if (part.instrument?.family === "keyboard") {
      if (part.staves.length > 2)
        diagnostics.push({ severity: "warning", code: "UNSUPPORTED_KEYBOARD_STAFF_LAYOUT", message: `Keyboard part ${part.id} has ${part.staves.length} staves; the supported piano policy is one or two staves` });
      if (part.staves.length === 2 && part.staves[0]?.measures.length !== part.staves[1]?.measures.length)
        diagnostics.push({ severity: "error", code: "KEYBOARD_STAFF_MEASURE_MISMATCH", message: `Keyboard part ${part.id} requires aligned measure counts across its two staves` });
    }
    for (const staff of part.staves)
      validateTablatureStaff(staff, diagnostics);
    for (const [staffIndex, staff] of part.staves.entries()) {
      checkUniqueId(staff.id, "staff", ids, diagnostics);
      if (staff.measures.length === 0) {
        diagnostics.push({
          severity: "error",
          code: "STAFF_WITHOUT_MEASURE",
          message: `Staff ${staff.id} must contain at least one measure`
        });
      }
      const openEndings = /* @__PURE__ */ new Set();
      for (const measure of staff.measures) {
        checkUniqueId(measure.id, "measure", ids, diagnostics);
        for (const symbol of measure.chordSymbols ?? []) {
          checkUniqueId(symbol.id, "chord symbol", ids, diagnostics);
          if (!isValidTimingPosition(symbol.onsetPosition))
            diagnostics.push({ severity: "error", code: "INVALID_CHORD_SYMBOL_ONSET", message: `Chord symbol ${symbol.id} onset must be a non-negative rational value` });
          if (!Number.isInteger(symbol.staffNumber) || symbol.staffNumber < 1)
            diagnostics.push({ severity: "error", code: "INVALID_CHORD_SYMBOL_STAFF", message: `Chord symbol ${symbol.id} staff number must be positive` });
          if (!"ABCDEFG".includes(symbol.root.step) || !Number.isFinite(symbol.root.alter))
            diagnostics.push({ severity: "error", code: "INVALID_CHORD_SYMBOL_ROOT", message: `Chord symbol ${symbol.id} has an invalid root` });
          if (symbol.quality.trim().length === 0)
            diagnostics.push({ severity: "error", code: "INVALID_CHORD_SYMBOL_QUALITY", message: `Chord symbol ${symbol.id} quality must not be empty` });
          else if (!resolveChordQuality(symbol.quality).supported)
            diagnostics.push({ severity: "warning", code: "UNSUPPORTED_CHORD_SYMBOL_QUALITY", message: `Chord symbol ${symbol.id} quality ${symbol.quality} is outside the bounded MusicXML quality registry` });
          if (symbol.bass !== void 0 && (!"ABCDEFG".includes(symbol.bass.step) || !Number.isFinite(symbol.bass.alter)))
            diagnostics.push({ severity: "error", code: "INVALID_CHORD_SYMBOL_BASS", message: `Chord symbol ${symbol.id} has an invalid bass note` });
          for (const alteration of symbol.alterations ?? []) {
            if (!Number.isInteger(alteration.degree) || alteration.degree < 1 || alteration.degree > 13 || !Number.isFinite(alteration.alter) || alteration.type !== void 0 && !["alter", "add", "subtract"].includes(alteration.type))
              diagnostics.push({ severity: "error", code: "INVALID_CHORD_SYMBOL_ALTERATION", message: `Chord symbol ${symbol.id} has an invalid degree alteration` });
          }
        }
        for (const hairpin of measure.hairpins ?? []) {
          checkUniqueId(hairpin.id, "dynamic hairpin", ids, diagnostics);
          if (!Number.isSafeInteger(hairpin.number) || hairpin.number < 1)
            diagnostics.push({ severity: "error", code: "INVALID_HAIRPIN_NUMBER", message: `Hairpin ${hairpin.id} number must be a positive integer` });
          if (hairpin.type !== "crescendo" && hairpin.type !== "diminuendo")
            diagnostics.push({ severity: "error", code: "INVALID_HAIRPIN_TYPE", message: `Hairpin ${hairpin.id} type must be crescendo or diminuendo` });
          if (!isValidTimingPosition(hairpin.startPosition) || !isValidTimingPosition(hairpin.endPosition))
            diagnostics.push({ severity: "error", code: "INVALID_HAIRPIN_POSITION", message: `Hairpin ${hairpin.id} positions must be non-negative rational values` });
          else if (compareTimingPositions(hairpin.endPosition, hairpin.startPosition) <= 0)
            diagnostics.push({ severity: "error", code: "INVALID_HAIRPIN_SPAN", message: `Hairpin ${hairpin.id} end must follow its start` });
          else if (hairpin.startMeasureId === void 0 && Number.isInteger(measure.meter.beats) && measure.meter.beats > 0 && Number.isInteger(measure.meter.beatUnit) && measure.meter.beatUnit > 0 && compareTimingPositions(hairpin.endPosition, timingPosition(measure.meter.beats, measure.meter.beatUnit)) > 0)
            diagnostics.push({ severity: "error", code: "HAIRPIN_OUTSIDE_MEASURE", message: `Hairpin ${hairpin.id} ends after measure ${measure.id}` });
          if (hairpin.startMeasureId !== void 0 && hairpin.startMeasureId.trim().length === 0)
            diagnostics.push({ severity: "error", code: "INVALID_HAIRPIN_START_MEASURE", message: `Hairpin ${hairpin.id} start measure reference must not be empty` });
          if (hairpin.placement !== void 0 && hairpin.placement !== "above" && hairpin.placement !== "below")
            diagnostics.push({ severity: "error", code: "INVALID_HAIRPIN_PLACEMENT", message: `Hairpin ${hairpin.id} placement must be above or below` });
        }
        const hairpins = measure.hairpins ?? [];
        for (let index = 0; index < hairpins.length; index += 1)
          for (let otherIndex = index + 1; otherIndex < hairpins.length; otherIndex += 1) {
            const first = hairpins[index];
            const second = hairpins[otherIndex];
            if (first === void 0 || second === void 0 || first.number !== second.number)
              continue;
            if (![first.startPosition, first.endPosition, second.startPosition, second.endPosition].every(isValidTimingPosition))
              continue;
            if (compareTimingPositions(first.endPosition, first.startPosition) <= 0 || compareTimingPositions(second.endPosition, second.startPosition) <= 0)
              continue;
            if (compareTimingPositions(first.startPosition, second.endPosition) < 0 && compareTimingPositions(second.startPosition, first.endPosition) < 0)
              diagnostics.push({ severity: "error", code: "OVERLAPPING_HAIRPIN_NUMBER", message: `Overlapping hairpins ${first.id} and ${second.id} reuse wedge number ${first.number}` });
          }
        for (const direction of measure.directions ?? []) {
          checkUniqueId(direction.id, "direction", ids, diagnostics);
          if (direction.kind !== "tempo" && direction.kind !== "dynamic" && direction.kind !== "text" && direction.kind !== "navigation") {
            diagnostics.push({ severity: "error", code: "UNSUPPORTED_DIRECTION_KIND", message: `Direction ${direction.id} kind is unsupported` });
          }
          if (direction.kind === "navigation" && direction.value !== "segno" && direction.value !== "coda")
            diagnostics.push({ severity: "error", code: "INVALID_NAVIGATION_MARK", message: `Navigation mark ${direction.id} must be segno or coda` });
          if (direction.targetId !== void 0 && (direction.kind !== "navigation" || direction.targetId.trim().length === 0))
            diagnostics.push({ severity: "error", code: "INVALID_NAVIGATION_TARGET_ID", message: `Direction ${direction.id} target label requires a navigation mark and non-empty text` });
          if (direction.placement !== void 0 && direction.placement !== "above" && direction.placement !== "below") {
            diagnostics.push({ severity: "error", code: "INVALID_DIRECTION_PLACEMENT", message: `Direction ${direction.id} placement is unsupported` });
          }
          if (direction.value.trim().length === 0) {
            diagnostics.push({ severity: "warning", code: "EMPTY_DIRECTION", message: `Direction ${direction.id} is empty` });
          }
        }
        for (const control of measure.navigationControls ?? []) {
          if (!("da-capo" === control.kind || "dal-segno" === control.kind || "to-coda" === control.kind || "fine" === control.kind))
            diagnostics.push({ severity: "error", code: "INVALID_NAVIGATION_CONTROL", message: `Measure ${measure.id} has an unsupported playback navigation control` });
          if ((control.kind === "dal-segno" || control.kind === "to-coda") && control.targetId !== void 0 && control.targetId.trim().length === 0)
            diagnostics.push({ severity: "error", code: "INVALID_NAVIGATION_TARGET_ID", message: `Measure ${measure.id} navigation control target label must not be empty` });
          if ((control.kind === "da-capo" || control.kind === "fine") && control.targetId !== void 0)
            diagnostics.push({ severity: "error", code: "INVALID_NAVIGATION_TARGET_ID", message: `Measure ${measure.id} ${control.kind} control must not specify a target label` });
        }
        validatePositiveInteger(measure.number, `measure ${measure.id} number`, diagnostics);
        validateMeter(measure.meter, measure.id, diagnostics);
        validateClef(measure.clef, measure.id, diagnostics);
        validateKeySignature(measure.keySignature, measure.id, diagnostics, part.instrument?.family === "percussion" || measure.clef.sign === "percussion");
        for (const barline of measure.barlines ?? []) {
          if (barline.location !== "left" && barline.location !== "middle" && barline.location !== "right") {
            diagnostics.push({ severity: "error", code: "INVALID_BARLINE_LOCATION", message: `Measure ${measure.id} has an unsupported barline location` });
          }
          if (barline.repeat !== void 0) {
            if (barline.repeat.direction !== "forward" && barline.repeat.direction !== "backward")
              diagnostics.push({ severity: "error", code: "INVALID_REPEAT_DIRECTION", message: `Measure ${measure.id} repeat direction is unsupported` });
            if (barline.repeat.times !== void 0 && (!Number.isInteger(barline.repeat.times) || barline.repeat.times < 2))
              diagnostics.push({ severity: "error", code: "INVALID_REPEAT_TIMES", message: `Measure ${measure.id} repeat times must be an integer of at least 2` });
          }
          if (barline.ending !== void 0) {
            if (barline.ending.number.trim().length === 0 || !["start", "stop", "discontinue"].includes(barline.ending.type)) {
              diagnostics.push({ severity: "error", code: "INVALID_ENDING_MARK", message: `Measure ${measure.id} has an invalid ending mark` });
            } else if (staffIndex === 0) {
              const key = barline.ending.number.trim();
              if (barline.ending.type === "start") {
                if (openEndings.has(key))
                  diagnostics.push({ severity: "error", code: "DUPLICATE_ENDING_START", message: `Ending ${key} starts again before it closes in part ${part.id}` });
                openEndings.add(key);
              } else if (!openEndings.delete(key)) {
                diagnostics.push({ severity: "error", code: "ENDING_WITHOUT_START", message: `Ending ${key} closes without a matching start in part ${part.id}` });
              }
            }
          }
        }
        if (measure.tempo !== void 0) {
          validateTempo(measure.tempo, measure.id, diagnostics);
        }
        if (measure.voices.length === 0) {
          diagnostics.push({
            severity: "error",
            code: "MEASURE_WITHOUT_VOICE",
            message: `Measure ${measure.id} must contain at least one voice`
          });
        }
        for (const voice of measure.voices) {
          checkUniqueId(voice.id, "voice", ids, diagnostics);
          let totalDuration = 0;
          let latestEnd = 0;
          let latestEndPosition;
          let previousOnset;
          let previousOnsetPosition;
          let hasOnset = false;
          for (const event of voice.events) {
            if (event === null || typeof event !== "object") {
              diagnostics.push({ severity: "error", code: "INVALID_EVENT", message: `Voice ${voice.id} contains a malformed event` });
              continue;
            }
            if (event.kind !== "note" && event.kind !== "rest" && event.kind !== "unpitched" && event.kind !== "chord") {
              diagnostics.push({ severity: "error", code: "UNSUPPORTED_EVENT_KIND", message: `Event ${String(event.id ?? "<unknown>")} kind is unsupported` });
              continue;
            }
            checkUniqueId(event.id, "event", ids, diagnostics);
            if (event.onset !== void 0 && (!Number.isFinite(event.onset) || event.onset < 0)) {
              diagnostics.push({ severity: "error", code: "INVALID_EVENT_ONSET", message: `Event ${event.id} onset must be finite and non-negative` });
            }
            validateDuration(event.duration, event.id, diagnostics);
            if (event.kind !== "rest" && event.articulationPlacement !== void 0 && event.articulationPlacement !== "above" && event.articulationPlacement !== "below") {
              diagnostics.push({ severity: "error", code: "INVALID_ARTICULATION_PLACEMENT", message: `Event ${event.id} articulation placement must be above or below` });
            }
            if (event.kind === "note" || event.kind === "chord") {
              for (const technique of event.stringTechniques ?? []) {
                if (!supportedStringTechniques.has(technique))
                  diagnostics.push({ severity: "error", code: "UNSUPPORTED_STRING_TECHNIQUE", message: `Event ${event.id} has an unsupported string technique` });
              }
              if ((event.stringTechniques?.length ?? 0) > 0 && part.instrument !== void 0 && part.instrument.family !== "strings") {
                diagnostics.push({ severity: "warning", code: "STRING_TECHNIQUE_ON_NON_STRING_INSTRUMENT", message: `Part ${part.id} uses a string-family technique with declared instrument family ${part.instrument.family}` });
              }
            }
            if (event.duration === void 0 || event.duration === null || typeof event.duration !== "object") {
              continue;
            }
            if (event.tuplet !== void 0) {
              validateTuplet(event.tuplet, event.id, diagnostics);
            }
            const eventDuration = durationValue(event.duration);
            totalDuration += eventDuration;
            if (event.onsetPosition !== void 0 && !isValidTimingPosition(event.onsetPosition)) {
              diagnostics.push({
                severity: "error",
                code: "INVALID_EVENT_ONSET_POSITION",
                message: `Event ${event.id} onset position must be a non-negative rational value`
              });
            }
            if (event.onsetPosition !== void 0 && isValidTimingPosition(event.onsetPosition)) {
              if (previousOnsetPosition !== void 0 && compareTimingPositions(event.onsetPosition, previousOnsetPosition) < 0) {
                diagnostics.push({
                  severity: "warning",
                  code: "EVENT_TIMELINE_OUT_OF_ORDER",
                  message: `Event ${event.id} onset precedes the previous event in voice ${voice.id}`
                });
              }
              previousOnsetPosition = event.onsetPosition;
              if (isValidDurationShape(event.duration) && isValidTupletShape(event.tuplet)) {
                const eventEnd = addTimingPositions(event.onsetPosition, effectiveTimingDuration(event.duration, event.tuplet));
                if (latestEndPosition === void 0 || compareTimingPositions(eventEnd, latestEndPosition) > 0)
                  latestEndPosition = eventEnd;
              }
            }
            if (event.onsetPosition === void 0 && event.onset !== void 0 && Number.isFinite(event.onset)) {
              hasOnset = true;
              if (previousOnset !== void 0 && event.onset < previousOnset) {
                diagnostics.push({
                  severity: "warning",
                  code: "EVENT_TIMELINE_OUT_OF_ORDER",
                  message: `Event ${event.id} onset precedes the previous event in voice ${voice.id}`
                });
              }
              previousOnset = event.onset;
              if (Number.isFinite(eventDuration))
                latestEnd = Math.max(latestEnd, event.onset + eventDuration);
            }
            if (event.kind === "note" || event.kind === "chord") {
              if (event.crossStaffFrom !== void 0 && (!Number.isInteger(event.crossStaffFrom) || event.crossStaffFrom <= 0))
                diagnostics.push({ severity: "error", code: "INVALID_CROSS_STAFF_SOURCE", message: `Event ${event.id} cross-staff source must be a positive staff number` });
              else if (event.crossStaffFrom !== void 0 && event.crossStaffFrom > part.staves.length)
                diagnostics.push({ severity: "error", code: "CROSS_STAFF_SOURCE_OUT_OF_RANGE", message: `Event ${event.id} cross-staff source ${event.crossStaffFrom} does not exist in part ${part.id}` });
              for (const beam of event.beamMarkers ?? []) {
                if (!Number.isInteger(beam.number) || beam.number <= 0 || !["begin", "continue", "end", "forward hook", "backward hook"].includes(beam.value))
                  diagnostics.push({ severity: "error", code: "INVALID_BEAM_MARKER", message: `Event ${event.id} has an invalid beam marker` });
              }
              for (const [graceIndex, grace] of (event.graceNotes ?? []).entries()) {
                validatePitch(grace.pitch, `${event.id}-grace-${graceIndex + 1}`, diagnostics);
                if (grace.slash !== void 0 && typeof grace.slash !== "boolean")
                  diagnostics.push({ severity: "error", code: "INVALID_GRACE_NOTE_SLASH", message: `Event ${event.id} grace note slash flag must be boolean` });
                for (const field of ["stealTimePrevious", "stealTimeFollowing"]) {
                  const percentage = grace[field];
                  if (percentage !== void 0 && (!Number.isFinite(percentage) || percentage < 0 || percentage > 100))
                    diagnostics.push({ severity: "error", code: "INVALID_GRACE_STEAL_PERCENTAGE", message: `Event ${event.id} grace note ${field} must be a finite percentage from 0 to 100` });
                }
                if (grace.makeTime !== void 0)
                  validateDuration(grace.makeTime, `${event.id}-grace-${graceIndex + 1}`, diagnostics);
              }
              for (const lyric of event.lyricSyllables ?? []) {
                if (lyric.verse.trim().length === 0 || lyric.text.trim().length === 0)
                  diagnostics.push({ severity: "error", code: "INVALID_LYRIC_TEXT", message: `Event ${event.id} lyric verse and text must not be empty` });
                if (lyric.syllabic !== void 0 && !["single", "begin", "middle", "end"].includes(lyric.syllabic))
                  diagnostics.push({ severity: "error", code: "INVALID_LYRIC_SYLLABIC", message: `Event ${event.id} lyric syllabic value is unsupported` });
                if (lyric.extend !== void 0 && !["start", "continue", "stop"].includes(lyric.extend))
                  diagnostics.push({ severity: "error", code: "INVALID_LYRIC_EXTEND", message: `Event ${event.id} lyric extension value is unsupported` });
              }
            }
            if (event.kind === "rest") {
              for (const beam of event.beamMarkers ?? []) {
                if (!Number.isInteger(beam.number) || beam.number <= 0 || !["begin", "continue", "end", "forward hook", "backward hook"].includes(beam.value))
                  diagnostics.push({ severity: "error", code: "INVALID_BEAM_MARKER", message: `Event ${event.id} has an invalid beam marker` });
              }
            }
            if (event.kind === "unpitched") {
              if (!"ABCDEFG".includes(event.displayStep))
                diagnostics.push({ severity: "error", code: "INVALID_UNPITCHED_DISPLAY_STEP", message: `Event ${event.id} display step must be A through G` });
              if (!Number.isInteger(event.displayOctave))
                diagnostics.push({ severity: "error", code: "INVALID_UNPITCHED_DISPLAY_OCTAVE", message: `Event ${event.id} display octave must be an integer` });
              if (event.instrumentId !== void 0 && event.instrumentId.trim().length === 0)
                diagnostics.push({ severity: "error", code: "INVALID_PERCUSSION_INSTRUMENT_ID", message: `Event ${event.id} percussion instrument id must not be empty` });
              else if (event.instrumentId !== void 0 && !instrumentDeclarationIds.has(event.instrumentId))
                diagnostics.push({ severity: "error", code: "UNDECLARED_PERCUSSION_INSTRUMENT_ID", message: `Event ${event.id} references undeclared score-instrument id ${event.instrumentId}` });
            } else if (event.kind === "note") {
              validatePitch(event.pitch, event.id, diagnostics);
            } else if (event.kind === "chord") {
              if (event.pitches.length === 0) {
                diagnostics.push({
                  severity: "error",
                  code: "EMPTY_CHORD",
                  message: `Chord ${event.id} must contain at least one pitch`
                });
              }
              for (const pitch of event.pitches) {
                validatePitch(pitch, event.id, diagnostics);
              }
              if (event.pitchTies !== void 0 && (event.pitchTies.length !== event.pitches.length || event.pitchTies.some((ties) => ties.tieStart !== void 0 && typeof ties.tieStart !== "boolean" || ties.tieStop !== void 0 && typeof ties.tieStop !== "boolean"))) {
                diagnostics.push({ severity: "error", code: "INVALID_CHORD_TIES", message: `Chord ${event.id} tie flags must align with its pitches` });
              }
            }
          }
          const expectedDuration = measure.meter.beats / measure.meter.beatUnit;
          const occupiedDuration = hasOnset ? latestEnd : totalDuration;
          const exactMeasureOverflow = latestEndPosition !== void 0 && compareTimingPositions(latestEndPosition, timingPosition(measure.meter.beats, measure.meter.beatUnit)) > 0;
          if (exactMeasureOverflow || latestEndPosition === void 0 && Number.isFinite(occupiedDuration) && occupiedDuration > expectedDuration + Number.EPSILON) {
            const occupiedLabel = latestEndPosition === void 0 ? occupiedDuration : timingPositionValue(latestEndPosition);
            diagnostics.push({
              severity: "error",
              code: "MEASURE_OVERFULL",
              message: `Voice ${voice.id} exceeds measure ${measure.id} duration at onset ${occupiedLabel}`
            });
          }
        }
      }
      if (staffIndex === 0)
        for (const ending of openEndings)
          diagnostics.push({ severity: "error", code: "UNCLOSED_ENDING", message: `Ending ${ending} is not closed in part ${part.id}` });
    }
  }
  return diagnostics;
}
function serializeScore(document) {
  return JSON.stringify(document);
}
function parseScore(source) {
  let parsed;
  try {
    parsed = JSON.parse(source);
  } catch (error) {
    return {
      document: null,
      diagnostics: [{
        severity: "error",
        code: "MALFORMED_SCORE_JSON",
        message: error instanceof Error ? error.message : "Score JSON is malformed"
      }]
    };
  }
  if (!isScoreRootShape(parsed)) {
    return {
      document: null,
      diagnostics: [{
        severity: "error",
        code: "INVALID_SCORE_DOCUMENT",
        message: "Serialized score must contain a schemaVersion, id, title, and parts array"
      }]
    };
  }
  const document = parsed;
  return { document, diagnostics: validateScore(document) };
}
function checkUniqueId(id, kind, ids, diagnostics) {
  if (ids.has(id)) {
    diagnostics.push({
      severity: "error",
      code: "DUPLICATE_ID",
      message: `Duplicate ${kind} id: ${id}`
    });
  }
  ids.add(id);
}
function validatePositiveInteger(value, label, diagnostics) {
  if (!Number.isInteger(value) || value <= 0) {
    diagnostics.push({ severity: "error", code: "INVALID_INTEGER", message: `${label} must be positive` });
  }
}
function validateMeter(meter, measureId, diagnostics) {
  validatePositiveInteger(meter.beats, `measure ${measureId} beats`, diagnostics);
  validatePositiveInteger(meter.beatUnit, `measure ${measureId} beat unit`, diagnostics);
}
function validateClef(clef, measureId, diagnostics) {
  if (clef.line !== void 0) {
    validatePositiveInteger(clef.line, `measure ${measureId} clef line`, diagnostics);
  }
  if (clef.octaveChange !== void 0 && !Number.isInteger(clef.octaveChange)) {
    diagnostics.push({
      severity: "error",
      code: "INVALID_CLEF_OCTAVE_CHANGE",
      message: `Measure ${measureId} clef octave change must be an integer`
    });
  }
}
function validateKeySignature(keySignature, measureId, diagnostics, allowNoKey) {
  if (!Number.isInteger(keySignature.fifths)) {
    diagnostics.push({
      severity: "error",
      code: "INVALID_KEY_SIGNATURE",
      message: `Measure ${measureId} key signature fifths must be an integer`
    });
  }
  if (keySignature.mode !== "major" && keySignature.mode !== "minor" && !(allowNoKey && keySignature.mode === "none")) {
    diagnostics.push({
      severity: "error",
      code: "INVALID_KEY_SIGNATURE",
      message: `Measure ${measureId} key signature mode is unsupported`
    });
  }
}
function validateTempo(tempo, measureId, diagnostics) {
  if (!Number.isFinite(tempo.beatsPerMinute) || tempo.beatsPerMinute <= 0) {
    diagnostics.push({
      severity: "error",
      code: "INVALID_TEMPO",
      message: `Measure ${measureId} tempo must be finite and positive`
    });
  }
  validatePositiveInteger(tempo.beatUnit, `measure ${measureId} tempo beat unit`, diagnostics);
}
function validateTuplet(tuplet, eventId, diagnostics) {
  if (!Number.isInteger(tuplet.actual) || tuplet.actual <= 0 || !Number.isInteger(tuplet.normal) || tuplet.normal <= 0) {
    diagnostics.push({
      severity: "error",
      code: "INVALID_TUPLET_RATIO",
      message: `Event ${eventId} tuplet ratio must contain positive integers`
    });
  }
}
function validateTablatureStaff(staff, diagnostics) {
  if (staff.notationKind !== "tablature") {
    if (staff.tuning !== void 0)
      diagnostics.push({ severity: "error", code: "TAB_TUNING_ON_STANDARD_STAFF", message: `Staff ${staff.id} has tuning metadata but is not a tablature staff` });
    return;
  }
  const tuning = staff.tuning ?? [];
  if (tuning.length < 1 || tuning.length > 12)
    diagnostics.push({ severity: "error", code: "INVALID_TAB_TUNING", message: `Tablature staff ${staff.id} must have between 1 and 12 tuned strings` });
  tuning.forEach((pitch, index) => validatePitch(pitch, `${staff.id}-string-${index + 1}`, diagnostics));
  for (const measure of staff.measures)
    for (const voice of measure.voices)
      for (const event of voice.events) {
        const positions = event.kind === "note" ? event.tablature === void 0 ? [] : [event.tablature] : event.kind === "chord" ? event.tablaturePositions ?? [] : [];
        if ((event.kind === "note" || event.kind === "chord") && positions.length === 0)
          diagnostics.push({ severity: "warning", code: "TAB_EVENT_WITHOUT_POSITION", message: `Tablature event ${event.id} has no string/fret position` });
        for (const position of positions) {
          if (!Number.isInteger(position.string) || position.string < 1 || position.string > tuning.length)
            diagnostics.push({ severity: "error", code: "INVALID_TAB_STRING", message: `Tablature event ${event.id} references string ${String(position.string)} outside tuning` });
          if (!Number.isInteger(position.fret) || position.fret < 0 || position.fret > fretsForStaff(staff))
            diagnostics.push({ severity: "error", code: "INVALID_TAB_FRET", message: `Tablature event ${event.id} has an invalid fret` });
          if (position.linkedEventId !== void 0 && position.linkedEventId.trim().length === 0)
            diagnostics.push({ severity: "error", code: "INVALID_TAB_LINK", message: `Tablature event ${event.id} has an empty linked standard-note id` });
          for (const technique of position.techniques ?? [])
            if (!["hammer-on", "pull-off", "slide", "bend"].includes(technique))
              diagnostics.push({ severity: "error", code: "UNSUPPORTED_TAB_TECHNIQUE", message: `Tablature event ${event.id} has an unsupported technique` });
        }
      }
}
function fretsForStaff(_staff) {
  return 36;
}
function validateInstrumentRange(part, diagnostics) {
  const range = part.instrument?.range;
  if (range === void 0 || !isValidPitch(range.lowest) || !isValidPitch(range.highest))
    return;
  for (const staff of part.staves)
    for (const measure of staff.measures)
      for (const voice of measure.voices)
        for (const event of voice.events) {
          const pitches = event.kind === "note" ? [event.pitch] : event.kind === "chord" ? event.pitches : [];
          for (const pitch of pitches) {
            if (!isValidPitch(pitch))
              continue;
            if (pitchMidi(pitch) < pitchMidi(range.lowest) || pitchMidi(pitch) > pitchMidi(range.highest))
              diagnostics.push({ severity: "warning", code: "INSTRUMENT_RANGE_EXCEEDED", message: `Part ${part.id} event ${event.id} is outside the declared written range` });
          }
        }
}
function isValidPitch(pitch) {
  return pitch !== null && typeof pitch === "object" && ["A", "B", "C", "D", "E", "F", "G"].includes(pitch.step) && Number.isInteger(pitch.octave) && Number.isFinite(pitch.alter);
}
function pitchMidi(pitch) {
  const natural = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  return (pitch.octave + 1) * 12 + natural[pitch.step] + pitch.alter;
}
function validatePitch(pitch, eventId, diagnostics) {
  if (!"ABCDEFG".includes(pitch.step)) {
    diagnostics.push({
      severity: "error",
      code: "INVALID_PITCH_STEP",
      message: `Event ${eventId} pitch step is unsupported`
    });
  }
  if (!Number.isFinite(pitch.alter)) {
    diagnostics.push({
      severity: "error",
      code: "INVALID_PITCH_ALTER",
      message: `Event ${eventId} pitch alter must be finite`
    });
  }
  if (!Number.isInteger(pitch.octave)) {
    diagnostics.push({
      severity: "error",
      code: "INVALID_PITCH_OCTAVE",
      message: `Event ${eventId} pitch octave must be an integer`
    });
  }
}
function isValidTimingPosition(value) {
  return Number.isInteger(value.numerator) && value.numerator >= 0 && Number.isInteger(value.denominator) && value.denominator > 0;
}
function isValidDurationShape(value) {
  return Number.isInteger(value.numerator) && value.numerator > 0 && Number.isInteger(value.denominator) && value.denominator > 0;
}
function isValidTupletShape(value) {
  return value === void 0 || Number.isInteger(value.actual) && value.actual > 0 && Number.isInteger(value.normal) && value.normal > 0;
}
function validateDuration(value, eventId, diagnostics) {
  if (value === void 0 || value === null || typeof value !== "object") {
    diagnostics.push({ severity: "error", code: "INVALID_DURATION", message: `Event ${eventId} has invalid duration` });
    return;
  }
  try {
    const normalized = duration(value.numerator, value.denominator);
    if (normalized.numerator !== value.numerator || normalized.denominator !== value.denominator) {
      diagnostics.push({
        severity: "warning",
        code: "NON_NORMALIZED_DURATION",
        message: `Event ${eventId} duration is not normalized`
      });
    }
  } catch (error) {
    diagnostics.push({
      severity: "error",
      code: "INVALID_DURATION",
      message: error instanceof Error ? error.message : `Event ${eventId} has invalid duration`
    });
  }
}
function isScoreRootShape(value) {
  if (value === null || typeof value !== "object")
    return false;
  const candidate = value;
  return "schemaVersion" in candidate && typeof candidate.id === "string" && typeof candidate.title === "string" && Array.isArray(candidate.parts);
}

// dist/music/tablature.js
var DEFAULTS = { measureWidth: 180, stringSpacing: 10, originX: 0, originY: 0 };
function linkTablature(document) {
  const diagnostics = [];
  const parts = document.parts.map((part) => {
    const standardStaves = part.staves.filter((staff) => staff.notationKind !== "tablature");
    const standardEvents = standardStaves.flatMap((staff) => staff.measures.flatMap((measure) => measure.voices.flatMap((voice) => voice.events.filter(isPitchedEvent).map((event) => ({ event })))));
    const staves = part.staves.map((staff) => staff.notationKind !== "tablature" ? staff : linkTabStaff(staff, standardEvents, diagnostics));
    return { ...part, staves };
  });
  return { document: { ...document, parts }, diagnostics };
}
function linkTabStaff(staff, standardEvents, diagnostics) {
  const measures = staff.measures.map((measure) => ({
    ...measure,
    voices: measure.voices.map((voice) => ({
      ...voice,
      events: voice.events.map((event) => {
        if (event.kind === "note" && event.tablature !== void 0) {
          const match = findMatch(event.pitch, event, standardEvents);
          return { ...event, tablature: linkedPosition(event.tablature, match, event.id, diagnostics) };
        }
        if (event.kind === "chord" && event.tablaturePositions !== void 0) {
          const positions = event.tablaturePositions.map((position, index) => {
            const pitch = event.pitches[index];
            const match = pitch === void 0 ? void 0 : findMatch(pitch, event, standardEvents);
            return linkedPosition(position, match, event.id, diagnostics);
          });
          return { ...event, tablaturePositions: positions };
        }
        return event;
      })
    }))
  }));
  return { ...staff, measures };
}
function isPitchedEvent(event) {
  return event.kind === "note" || event.kind === "chord";
}
function findMatch(pitch, tabEvent, standardEvents) {
  const tabOnset = tabEvent.onsetPosition === void 0 ? tabEvent.onset ?? 0 : timingPositionValue(tabEvent.onsetPosition);
  const tabDuration = timingPositionValue(effectiveTimingDuration(tabEvent.duration, tabEvent.tuplet));
  return standardEvents.find(({ event }) => {
    const onset = event.onsetPosition === void 0 ? event.onset ?? 0 : timingPositionValue(event.onsetPosition);
    const duration2 = timingPositionValue(effectiveTimingDuration(event.duration, event.tuplet));
    if (Math.abs(onset - tabOnset) > 1e-9 || Math.abs(duration2 - tabDuration) > 1e-9)
      return false;
    return event.kind === "note" ? samePitch(event.pitch, pitch) : event.pitches.some((candidate) => samePitch(candidate, pitch));
  })?.event.id;
}
function samePitch(left, right) {
  return left.step === right.step && left.alter === right.alter && left.octave === right.octave;
}
function linkedPosition(position, match, eventId, diagnostics) {
  if (match === void 0) {
    diagnostics.push({ severity: "warning", code: "TAB_UNLINKED_EVENT", message: `Tablature event ${eventId} has no matching standard-notation event` });
    return position;
  }
  return { ...position, linkedEventId: match };
}
function layoutTablature(document, options = {}) {
  const resolved = { ...DEFAULTS, ...options };
  const diagnostics = [];
  const geometry = [];
  let staffOriginY = resolved.originY;
  for (const part of document.parts)
    for (const staff of part.staves) {
      if (staff.notationKind !== "tablature")
        continue;
      const stringCount = staff.tuning?.length ?? 6;
      const lineY = Array.from({ length: stringCount }, (_, index) => staffOriginY + index * resolved.stringSpacing);
      const measures = staff.measures.map((measure, measureIndex) => {
        const x = resolved.originX + measureIndex * resolved.measureWidth;
        const notes = measure.voices.flatMap((voice) => voice.events.flatMap((event) => tabNotes(event, x, resolved.measureWidth, measure.meter.beats / measure.meter.beatUnit, resolved.stringSpacing, lineY, diagnostics)));
        return { sourceId: measure.id, x, width: resolved.measureWidth, notes };
      });
      geometry.push({ staffId: staff.id, stringCount, lineY, measures });
      staffOriginY += Math.max(1, stringCount - 1) * resolved.stringSpacing + resolved.stringSpacing * 4;
    }
  return { geometry, diagnostics };
}
function tabNotes(event, x, width, measureWholeNotes, spacing, lineY, diagnostics) {
  if (event.kind !== "note" && event.kind !== "chord")
    return [];
  const positions = event.kind === "note" ? event.tablature === void 0 ? [] : [event.tablature] : event.tablaturePositions ?? [];
  const onset = event.onsetPosition === void 0 ? event.onset ?? 0 : timingPositionValue(event.onsetPosition);
  const centerX = x + spacing * 2 + Math.max(0, Math.min(1, onset / measureWholeNotes)) * (width - spacing * 4);
  return positions.flatMap((position, index) => {
    const y = lineY[position.string - 1];
    if (y === void 0) {
      diagnostics.push({ severity: "error", code: "TAB_STRING_OUT_OF_GEOMETRY", message: `Tablature event ${event.id} string ${position.string} has no geometry line` });
      return [];
    }
    const bounds = { x: centerX - spacing * 0.55, y: y - spacing * 0.7, width: spacing * 1.1, height: spacing * 1.4 };
    return [{ sourceId: `${event.id}-tab-${index + 1}`, eventId: event.id, string: position.string, fret: position.fret, techniques: position.techniques ?? [], ...position.linkedEventId === void 0 ? {} : { linkedEventId: position.linkedEventId }, center: { x: centerX, y }, bounds }];
  });
}
function renderTablatureSvg(geometry, title = "M Sharing tablature") {
  const body = [`<title id="tablature-title">${escapeXml(title)}</title>`, `<g id="tablature-score" data-kind="tablature">`];
  for (const staff of geometry) {
    body.push(`<g id="tab-staff-${escapeXml(staff.staffId)}" data-kind="tablature-staff" data-string-count="${staff.stringCount}">`);
    const lastMeasure = staff.measures[staff.measures.length - 1];
    for (const [index, y] of staff.lineY.entries())
      body.push(`<line data-kind="tablature-string" data-string="${index + 1}" x1="0" y1="${format(y)}" x2="${format((lastMeasure?.x ?? 0) + (lastMeasure?.width ?? 0))}" y2="${format(y)}" stroke="currentColor"/>`);
    for (const measure of staff.measures)
      for (const note of measure.notes)
        body.push(`<text data-kind="tablature-fret" data-source-id="${escapeXml(note.sourceId)}" data-linked-event-id="${escapeXml(note.linkedEventId ?? "")}" data-techniques="${escapeXml(note.techniques.join(","))}" x="${format(note.center.x)}" y="${format(note.center.y)}" text-anchor="middle" dominant-baseline="middle">${note.fret}</text>`);
    body.push("</g>");
  }
  body.push("</g>");
  const width = Math.max(1, ...geometry.flatMap((staff) => staff.measures.map((measure) => measure.x + measure.width)));
  const height = Math.max(1, ...geometry.flatMap((staff) => staff.lineY.map((line) => line + 20)));
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="tablature-title" width="${format(width)}" height="${format(height)}" viewBox="0 0 ${format(width)} ${format(height)}">${body.join("")}</svg>`, diagnostics: [] };
}
function format(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
}
function escapeXml(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

// dist/music/transposition.js
var steps = ["C", "D", "E", "F", "G", "A", "B"];
var naturalSemitones = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
var instrumentTranspositionPolicies = {
  bbclarinet: { chromaticSemitones: -2, diatonicSteps: -1 },
  bflatclarinet: { chromaticSemitones: -2, diatonicSteps: -1 },
  aclarinet: { chromaticSemitones: -3, diatonicSteps: -2 },
  clarinetina: { chromaticSemitones: -3, diatonicSteps: -2 },
  clarinetinbb: { chromaticSemitones: -2, diatonicSteps: -1 },
  clarinetinbflat: { chromaticSemitones: -2, diatonicSteps: -1 },
  ebclarinet: { chromaticSemitones: -9, diatonicSteps: -5 },
  eflatclarinet: { chromaticSemitones: -9, diatonicSteps: -5 },
  clarinetineb: { chromaticSemitones: -9, diatonicSteps: -5 },
  clarinetineflat: { chromaticSemitones: -9, diatonicSteps: -5 },
  altoclarinet: { chromaticSemitones: -9, diatonicSteps: -5 },
  ebaltoclarinet: { chromaticSemitones: -9, diatonicSteps: -5 },
  eflataltoclarinet: { chromaticSemitones: -9, diatonicSteps: -5 },
  altoclarinetineb: { chromaticSemitones: -9, diatonicSteps: -5 },
  altoclarinetineflat: { chromaticSemitones: -9, diatonicSteps: -5 },
  piccoloclarinet: { chromaticSemitones: -2, diatonicSteps: -1 },
  bassclarinet: { chromaticSemitones: -14, diatonicSteps: -8 },
  sopranosaxophone: { chromaticSemitones: -2, diatonicSteps: -1 },
  bbsopranosaxophone: { chromaticSemitones: -2, diatonicSteps: -1 },
  bflatsopranosaxophone: { chromaticSemitones: -2, diatonicSteps: -1 },
  sopranosaxophoneinbb: { chromaticSemitones: -2, diatonicSteps: -1 },
  sopranosaxophoneinbflat: { chromaticSemitones: -2, diatonicSteps: -1 },
  altosaxophone: { chromaticSemitones: -9, diatonicSteps: -5 },
  tenorsaxophone: { chromaticSemitones: -14, diatonicSteps: -8 },
  baritonesaxophone: { chromaticSemitones: -21, diatonicSteps: -12 },
  ebbaritonesaxophone: { chromaticSemitones: -21, diatonicSteps: -12 },
  eflatbaritonesaxophone: { chromaticSemitones: -21, diatonicSteps: -12 },
  baritonesaxophoneineb: { chromaticSemitones: -21, diatonicSteps: -12 },
  baritonesaxophoneineflat: { chromaticSemitones: -21, diatonicSteps: -12 },
  basssaxophone: { chromaticSemitones: -26, diatonicSteps: -15 },
  bbbasssaxophone: { chromaticSemitones: -26, diatonicSteps: -15 },
  bflatbasssaxophone: { chromaticSemitones: -26, diatonicSteps: -15 },
  basssaxophoneinbb: { chromaticSemitones: -26, diatonicSteps: -15 },
  basssaxophoneinbflat: { chromaticSemitones: -26, diatonicSteps: -15 },
  trumpetinbb: { chromaticSemitones: -2, diatonicSteps: -1 },
  bbtrumpet: { chromaticSemitones: -2, diatonicSteps: -1 },
  horninf: { chromaticSemitones: -7, diatonicSteps: -4 },
  frenchhorn: { chromaticSemitones: -7, diatonicSteps: -4 },
  englishhorn: { chromaticSemitones: -7, diatonicSteps: -4 },
  fenglishhorn: { chromaticSemitones: -7, diatonicSteps: -4 },
  englishhorninf: { chromaticSemitones: -7, diatonicSteps: -4 },
  coranglais: { chromaticSemitones: -7, diatonicSteps: -4 },
  coranglaisinf: { chromaticSemitones: -7, diatonicSteps: -4 },
  piccolo: { chromaticSemitones: 0, diatonicSteps: 0, octaveChange: 1 },
  guitar: { chromaticSemitones: 0, diatonicSteps: 0, octaveChange: -1 },
  doublebass: { chromaticSemitones: 0, diatonicSteps: 0, octaveChange: -1 }
};
function instrumentTranspositionPolicy(name) {
  const key = name.toLocaleLowerCase("en-US").replace(/[^a-z0-9]/g, "");
  const interval = instrumentTranspositionPolicies[key];
  return interval === void 0 ? void 0 : { ...interval };
}
function transposeScore(document, interval, options = {}) {
  const diagnostics = [];
  if (!Number.isInteger(interval.chromaticSemitones) || !Number.isInteger(interval.diatonicSteps) || interval.octaveChange !== void 0 && !Number.isInteger(interval.octaveChange)) {
    return { document, diagnostics: [diagnostic("error", "INVALID_TRANSPOSITION_INTERVAL", "Chromatic semitones, diatonic steps, and octave change must be integers")] };
  }
  const effectiveInterval = {
    chromaticSemitones: interval.chromaticSemitones + (interval.octaveChange ?? 0) * 12,
    diatonicSteps: interval.diatonicSteps + (interval.octaveChange ?? 0) * 7
  };
  const accidentalLimit = options.accidentalLimit ?? 2;
  const octaveRange = options.octaveRange ?? { minimum: -1, maximum: 9 };
  if (!Number.isFinite(accidentalLimit) || accidentalLimit < 0 || !Number.isInteger(octaveRange.minimum) || !Number.isInteger(octaveRange.maximum) || octaveRange.minimum > octaveRange.maximum) {
    return { document, diagnostics: [diagnostic("error", "INVALID_TRANSPOSITION_BOUNDS", "Transposition accidental and octave bounds are invalid")] };
  }
  if (options.keySignaturePolicy !== void 0 && options.keySignaturePolicy !== "preserve" && options.keySignaturePolicy !== "transpose") {
    return { document, diagnostics: [diagnostic("error", "INVALID_KEY_SIGNATURE_POLICY", "Key signature policy must be preserve or transpose")] };
  }
  const transposeEvent = (event) => {
    if (event.kind === "rest" || event.kind === "unpitched")
      return event;
    if (event.kind === "note")
      return { ...event, pitch: transposePitch(event.pitch, effectiveInterval, accidentalLimit, octaveRange, event.id, diagnostics) };
    return { ...event, pitches: event.pitches.map((pitch, index) => transposePitch(pitch, effectiveInterval, accidentalLimit, octaveRange, `${event.id}[${index}]`, diagnostics)) };
  };
  const fifthsDelta = 7 * effectiveInterval.chromaticSemitones - 12 * effectiveInterval.diatonicSteps;
  const parts = document.parts.map((part) => ({
    ...part,
    staves: part.staves.map((staff) => ({
      ...staff,
      measures: staff.measures.map((measure) => {
        const fifths = measure.keySignature.fifths + fifthsDelta;
        let keySignature = measure.keySignature;
        if ((options.keySignaturePolicy ?? "preserve") === "transpose") {
          if (!Number.isInteger(fifths) || fifths < -7 || fifths > 7) {
            diagnostics.push(diagnostic("error", "TRANSPOSITION_KEY_SIGNATURE_OUT_OF_RANGE", `Transposed key signature for measure ${measure.id} exceeds the supported -7..7 fifths range`));
          } else {
            keySignature = { ...measure.keySignature, fifths };
          }
        }
        return {
          ...measure,
          keySignature,
          voices: measure.voices.map((voice) => ({ ...voice, events: voice.events.map(transposeEvent) }))
        };
      })
    }))
  }));
  if (diagnostics.some((item) => item.severity === "error"))
    return { document, diagnostics };
  const candidate = { ...document, parts };
  return { document: candidate, diagnostics };
}
function transposeScoreByInstrumentInterval(document, instrumentInterval, options = {}) {
  return transposeScore(document, instrumentInterval, options);
}
function transposeScoreByInstrumentMetadata(document, direction = "written-to-concert", options = {}) {
  if (direction !== "written-to-concert" && direction !== "concert-to-written") {
    return { document, diagnostics: [diagnostic("error", "INVALID_INSTRUMENT_TRANSPOSITION_DIRECTION", "Direction must be written-to-concert or concert-to-written")] };
  }
  const diagnostics = [];
  const parts = document.parts.map((part) => {
    const interval = part.instrument?.transposition;
    if (interval === void 0) {
      diagnostics.push(diagnostic("error", "MISSING_INSTRUMENT_TRANSPOSITION", `Part ${part.id} has no declared instrument transposition interval`));
      return part;
    }
    const selected = direction === "written-to-concert" ? interval : { chromaticSemitones: -interval.chromaticSemitones, diatonicSteps: -interval.diatonicSteps, ...interval.octaveChange === void 0 ? {} : { octaveChange: -interval.octaveChange } };
    const result2 = transposeScore({ ...document, parts: [part] }, selected, options);
    diagnostics.push(...result2.diagnostics);
    return result2.document.parts[0] ?? part;
  });
  if (diagnostics.some((item) => item.severity === "error"))
    return { document, diagnostics };
  return { document: { ...document, parts }, diagnostics };
}
function transposePitch(pitch, interval, accidentalLimit, octaveRange, eventLabel, diagnostics) {
  const sourceIndex = steps.indexOf(pitch.step);
  if (sourceIndex < 0 || !Number.isInteger(pitch.octave) || !Number.isFinite(pitch.alter)) {
    diagnostics.push(diagnostic("error", "INVALID_TRANSPOSITION_PITCH", `Event ${eventLabel} has an invalid pitch`));
    return pitch;
  }
  const diatonicAbsolute = sourceIndex + interval.diatonicSteps;
  const octaveShift = Math.floor(diatonicAbsolute / 7);
  const targetIndex = (diatonicAbsolute % 7 + 7) % 7;
  const targetOctave = pitch.octave + octaveShift;
  if (targetOctave < octaveRange.minimum || targetOctave > octaveRange.maximum) {
    diagnostics.push(diagnostic("error", "TRANSPOSITION_OCTAVE_OUT_OF_RANGE", `Transposition of event ${eventLabel} exceeds the supported octave range ${octaveRange.minimum}..${octaveRange.maximum}`));
    return pitch;
  }
  const sourceMidi = (pitch.octave + 1) * 12 + naturalSemitones[pitch.step] + pitch.alter;
  const targetMidi = sourceMidi + interval.chromaticSemitones;
  const targetStep = steps[targetIndex];
  const targetAlter = targetMidi - ((targetOctave + 1) * 12 + naturalSemitones[targetStep]);
  if (!Number.isInteger(targetAlter) || Math.abs(targetAlter) > accidentalLimit) {
    diagnostics.push(diagnostic("error", "TRANSPOSITION_ACCIDENTAL_OUT_OF_RANGE", `Transposition of event ${eventLabel} requires accidental ${targetAlter}, beyond the supported +/-${accidentalLimit} range`));
    return pitch;
  }
  return { step: targetStep, alter: targetAlter, octave: targetOctave };
}
function diagnostic(severity, code, message) {
  return { severity, code, message };
}

// dist/music/percussion.js
var CATALOG = [
  { aliases: ["bass drum", "bass drum 1", "bass drum 2", "kick", "kick drum"], mapping: { staffPosition: 0, notehead: "normal", stemDirection: "up" } },
  { aliases: ["snare", "snare drum", "side drum", "acoustic snare"], mapping: { staffPosition: 4, notehead: "normal", stemDirection: "up" } },
  { aliases: ["closed hi-hat", "closed hihat", "hi-hat", "hihat", "pedal hi-hat"], mapping: { staffPosition: 8, notehead: "x", stemDirection: "up" } },
  { aliases: ["open hi-hat", "open hihat"], mapping: { staffPosition: 8, notehead: "x", stemDirection: "up" } },
  { aliases: ["ride cymbal", "ride bell", "crash cymbal", "crash"], mapping: { staffPosition: 6, notehead: "x", stemDirection: "up" } },
  { aliases: ["high tom", "hi tom", "high floor tom"], mapping: { staffPosition: 6, notehead: "normal", stemDirection: "up" } },
  { aliases: ["low tom", "lo tom", "low floor tom"], mapping: { staffPosition: 2, notehead: "normal", stemDirection: "down" } },
  { aliases: ["tambourine"], mapping: { staffPosition: 6, notehead: "diamond", stemDirection: "up" } },
  { aliases: ["cowbell"], mapping: { staffPosition: 4, notehead: "triangle", stemDirection: "up" } },
  { aliases: ["triangle"], mapping: { staffPosition: 6, notehead: "triangle", stemDirection: "up" } }
];
function normalize(value) {
  return value.toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
}
function percussionInstrumentMapping(id, name) {
  const haystack = [id, name].filter((value) => value !== void 0).map(normalize).join(" ");
  for (const entry of CATALOG)
    if (entry.aliases.some((alias) => haystack.includes(alias)))
      return entry.mapping;
  return void 0;
}

// dist/import/musicxml.js
var DEFAULT_PARSE_LIMITS = {
  maxInputBytes: 5 * 1024 * 1024,
  maxXmlDepth: 64,
  maxXmlNodes: 5e4,
  maxDiagnostics: 100
};
var HARD_PARSE_LIMITS = {
  maxInputBytes: 16 * 1024 * 1024,
  maxXmlDepth: 256,
  maxXmlNodes: 1e5,
  maxDiagnostics: 1e3
};
var DEFAULT_STATE = {
  divisions: 1,
  meter: { beats: 4, beatUnit: 4 },
  clef: { sign: "G", line: 2 },
  keySignature: { fifths: 0, mode: "major" }
};
function parseMusicXml(source, options = {}) {
  const requestedDiagnostics = options.maxDiagnostics ?? DEFAULT_PARSE_LIMITS.maxDiagnostics;
  const diagnostics = createBoundedDiagnostics(Number.isSafeInteger(requestedDiagnostics) && requestedDiagnostics >= 2 && requestedDiagnostics <= HARD_PARSE_LIMITS.maxDiagnostics ? requestedDiagnostics : DEFAULT_PARSE_LIMITS.maxDiagnostics);
  const limits = resolveParseLimits(options, diagnostics);
  if (limits === null)
    return { document: null, diagnostics };
  if (utf8ByteLengthExceeds(source, limits.maxInputBytes)) {
    diagnostics.push({ severity: "error", code: "MUSICXML_INPUT_LIMIT_EXCEEDED", message: `MusicXML input exceeds the ${limits.maxInputBytes}-byte limit` });
    return { document: null, diagnostics };
  }
  const root = parseXml(source, diagnostics, limits);
  if (root === null) {
    return { document: null, diagnostics };
  }
  if (root.name !== "score-partwise") {
    diagnostics.push(xmlDiagnostic("error", "UNSUPPORTED_MUSICXML_ROOT", "Only score-partwise MusicXML is supported", root));
    return { document: null, diagnostics };
  }
  warnUnsupportedChildren(root, ["work", "movement-title", "part-list", "part"], diagnostics, "UNSUPPORTED_SCORE_ELEMENT");
  const work = firstChild(root, "work");
  if (work !== void 0)
    warnUnsupportedChildren(work, ["work-title"], diagnostics, "UNSUPPORTED_WORK_ELEMENT");
  const partList = firstChild(root, "part-list");
  if (partList !== void 0)
    warnUnsupportedChildren(partList, ["score-part"], diagnostics, "UNSUPPORTED_PART_LIST_ELEMENT");
  for (const scorePart of children(partList, "score-part")) {
    warnUnsupportedChildren(scorePart, ["part-name", "score-instrument"], diagnostics, "UNSUPPORTED_PART_METADATA");
    for (const instrument of children(scorePart, "score-instrument"))
      warnUnsupportedChildren(instrument, ["instrument-name"], diagnostics, "UNSUPPORTED_INSTRUMENT_METADATA");
  }
  const title = firstChild(firstChild(root, "work"), "work-title")?.text.trim() || firstChild(root, "movement-title")?.text.trim() || "Untitled score";
  const partNodes = children(root, "part");
  if (partNodes.length === 0) {
    diagnostics.push(xmlDiagnostic("error", "MISSING_PART", "MusicXML score must contain at least one part", root));
    return { document: null, diagnostics };
  }
  const partNames = /* @__PURE__ */ new Map();
  const instrumentNames = /* @__PURE__ */ new Map();
  const instrumentDeclarationsByPart = /* @__PURE__ */ new Map();
  for (const scorePart of children(firstChild(root, "part-list"), "score-part")) {
    const id = attr(scorePart, "id");
    const name = childText(scorePart, "part-name");
    if (id !== void 0 && name !== void 0 && name.length > 0)
      partNames.set(id, name);
    const scoreInstruments = children(scorePart, "score-instrument");
    const instrumentDeclarations = scoreInstruments.flatMap((instrument) => {
      const instrumentId = attr(instrument, "id");
      const instrumentName2 = childText(instrument, "instrument-name");
      return instrumentId === void 0 || instrumentId.trim().length === 0 || instrumentName2 === void 0 || instrumentName2.trim().length === 0 ? [] : [{ id: instrumentId, name: instrumentName2 }];
    });
    if (id !== void 0)
      instrumentDeclarationsByPart.set(id, instrumentDeclarations);
    const instrumentName = childText(scoreInstruments[0], "instrument-name");
    if (id !== void 0 && instrumentName !== void 0 && instrumentName.length > 0)
      instrumentNames.set(id, instrumentName);
  }
  const parts = [];
  for (let partIndex = 0; partIndex < partNodes.length; partIndex += 1) {
    const partNode = partNodes[partIndex];
    if (partNode === void 0)
      continue;
    const partId = attr(partNode, "id") || `part-${partIndex + 1}`;
    parts.push(parsePart(partNode, partIndex, partNames, instrumentNames, instrumentDeclarationsByPart.get(partId) ?? [], diagnostics));
  }
  const document = {
    schemaVersion: 1,
    id: "musicxml-score",
    title,
    parts
  };
  const linked = linkTablature(document);
  diagnostics.push(...linked.diagnostics);
  return { document: linked.document, diagnostics };
}
function parseSafeXml(source, options = {}) {
  const requestedDiagnostics = options.maxDiagnostics ?? DEFAULT_PARSE_LIMITS.maxDiagnostics;
  const diagnostics = createBoundedDiagnostics(Number.isSafeInteger(requestedDiagnostics) && requestedDiagnostics >= 2 && requestedDiagnostics <= HARD_PARSE_LIMITS.maxDiagnostics ? requestedDiagnostics : DEFAULT_PARSE_LIMITS.maxDiagnostics);
  const limits = resolveParseLimits(options, diagnostics);
  if (limits === null)
    return { root: null, diagnostics };
  if (utf8ByteLengthExceeds(source, limits.maxInputBytes)) {
    diagnostics.push({ severity: "error", code: "XML_INPUT_LIMIT_EXCEEDED", message: `XML input exceeds the ${limits.maxInputBytes}-byte limit` });
    return { root: null, diagnostics };
  }
  return { root: parseXml(source, diagnostics, limits), diagnostics };
}
function parsePart(node, partIndex, partNames, instrumentNames, instrumentDeclarations, diagnostics) {
  warnUnsupportedChildren(node, ["measure"], diagnostics, "UNSUPPORTED_PART_ELEMENT");
  const partId = attr(node, "id") || `part-${partIndex + 1}`;
  const measureNodes = children(node, "measure");
  const staffNumbers = collectStaffNumbers(measureNodes, diagnostics);
  const declaredInstrumentNames = new Map(instrumentDeclarations.map(({ id, name }) => [id, name]));
  measureNodes.forEach((measure) => diagnosePercussionInstrumentReferences(measure, declaredInstrumentNames, diagnostics));
  const staves = [];
  for (const staffNumber of staffNumbers) {
    const measures = [];
    let state = DEFAULT_STATE;
    const openHairpins = /* @__PURE__ */ new Map();
    for (const [measureIndex, measureNode] of measureNodes.entries()) {
      const voiceHomeStaffNumbers = /* @__PURE__ */ new Map();
      for (const note of children(measureNode, "note")) {
        const voiceId = childText(note, "voice") || "1";
        const staffValue = Number(childText(note, "staff") ?? "1");
        if (Number.isInteger(staffValue) && staffValue > 0 && staffValue <= 64 && !voiceHomeStaffNumbers.has(voiceId))
          voiceHomeStaffNumbers.set(voiceId, staffValue);
      }
      const parsed = parseMeasure(measureNode, partIndex, measureIndex, state, diagnostics, staffNumber, true, voiceHomeStaffNumbers, openHairpins);
      state = parsed.state;
      measures.push(parsed.measure);
    }
    for (const [number, start] of [...openHairpins].sort(([left], [right]) => left - right))
      diagnostics.push(xmlDiagnostic("warning", "UNMATCHED_WEDGE_START", `Wedge start number ${number} (${start.type}) has no matching stop`, start.node));
    const metadata = parseStaffMetadata(measureNodes, staffNumber, diagnostics);
    staves.push({ id: `${partId}-staff-${staffNumber}`, name: `${partId} staff ${staffNumber}`, measures, ...metadata });
  }
  const transposition = parsePartTransposition(measureNodes, diagnostics);
  const instrumentName = instrumentNames.get(partId);
  const resolvedInstrumentName = instrumentName ?? partNames.get(partId) ?? partName(partId);
  const convention = instrumentConventionForName(resolvedInstrumentName);
  return {
    id: partId,
    name: partNames.get(partId) ?? partName(partId),
    staves,
    ...instrumentDeclarations.length === 0 ? {} : { instrumentDeclarations },
    ...instrumentName === void 0 && transposition === void 0 ? {} : {
      instrument: {
        name: resolvedInstrumentName,
        family: instrumentFamilyForName(resolvedInstrumentName),
        ...convention === void 0 ? {} : { convention },
        ...transposition === void 0 ? {} : { transposition }
      }
    }
  };
}
function diagnosePercussionInstrumentReferences(measure, declaredInstruments, diagnostics) {
  for (const note of children(measure, "note")) {
    if (firstChild(note, "unpitched") === void 0)
      continue;
    const instrument = firstChild(note, "instrument");
    if (instrument === void 0 || attr(instrument, "id") === void 0) {
      diagnostics.push(xmlDiagnostic("warning", "MISSING_PERCUSSION_INSTRUMENT_REFERENCE", "Unpitched note has no instrument id reference", instrument ?? note));
      continue;
    }
    const instrumentId = attr(instrument, "id").trim();
    const instrumentName = declaredInstruments.get(instrumentId);
    if (instrumentId.length > 0 && instrumentName === void 0) {
      diagnostics.push(xmlDiagnostic("warning", "UNKNOWN_PERCUSSION_INSTRUMENT_REFERENCE", `Unpitched note references undeclared score-instrument id ${instrumentId}`, instrument));
    } else if (instrumentId.length > 0 && percussionInstrumentMapping(instrumentId, instrumentName) === void 0) {
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_PERCUSSION_INSTRUMENT_MAPPING", `No owned percussion mapping exists for declared instrument ${instrumentName}; display position is retained`, instrument));
    }
  }
}
function parsePartTransposition(measures, diagnostics) {
  let selected;
  for (const measure of measures) {
    const node = firstChild(firstChild(measure, "attributes"), "transpose");
    if (node === void 0)
      continue;
    warnUnsupportedChildren(node, ["diatonic", "chromatic", "octave-change"], diagnostics, "UNSUPPORTED_TRANSPOSITION_ELEMENT");
    const chromaticSemitones = parseInteger(childText(node, "chromatic") ?? "0", "INVALID_INSTRUMENT_TRANSPOSITION", "MusicXML chromatic transposition must be an integer", node, diagnostics);
    const diatonicSteps = parseInteger(childText(node, "diatonic") ?? "0", "INVALID_INSTRUMENT_TRANSPOSITION", "MusicXML diatonic transposition must be an integer", node, diagnostics);
    if (chromaticSemitones === void 0 || diatonicSteps === void 0)
      return void 0;
    const octaveChangeText = childText(node, "octave-change");
    const octaveChange = octaveChangeText === void 0 ? void 0 : parseInteger(octaveChangeText, "INVALID_INSTRUMENT_TRANSPOSITION", "MusicXML octave-change transposition must be an integer", node, diagnostics);
    if (octaveChangeText !== void 0 && octaveChange === void 0)
      return void 0;
    if (selected !== void 0 && (selected.chromaticSemitones !== chromaticSemitones || selected.diatonicSteps !== diatonicSteps || (selected.octaveChange ?? 0) !== (octaveChange ?? 0))) {
      diagnostics.push(xmlDiagnostic("warning", "CONFLICTING_INSTRUMENT_TRANSPOSITION", "Part changes its instrument transposition across measures; the first declared interval is retained", node));
      continue;
    }
    selected ?? (selected = { chromaticSemitones, diatonicSteps, ...octaveChange === void 0 ? {} : { octaveChange } });
  }
  return selected;
}
function parseStaffMetadata(measures, staffNumber, diagnostics) {
  for (const measure of measures) {
    const attributes = firstChild(measure, "attributes");
    const details = staffAttribute(attributes ?? measure, "staff-details", staffNumber);
    if (details === void 0)
      continue;
    warnUnsupportedChildren(details, ["staff-lines", "staff-tuning"], diagnostics, "UNSUPPORTED_STAFF_DETAILS_ELEMENT");
    const linesText = childText(details, "staff-lines");
    const lines = linesText === void 0 ? void 0 : parsePositiveInteger(linesText, "INVALID_TAB_STRING_COUNT", "MusicXML staff-lines must be a positive integer", details, diagnostics);
    const tuning = children(details, "staff-tuning").flatMap((node) => {
      const line = parsePositiveInteger(attr(node, "line") ?? "", "INVALID_TAB_TUNING_LINE", "MusicXML staff-tuning line must be a positive integer", node, diagnostics);
      const step = childText(node, "tuning-step");
      const octave = parseInteger(childText(node, "tuning-octave") ?? "", "INVALID_TAB_TUNING_OCTAVE", "MusicXML tuning-octave must be an integer", node, diagnostics);
      const alterText = childText(node, "tuning-alter");
      const alter = alterText === void 0 ? 0 : Number(alterText);
      if (line === void 0 || octave === void 0 || step === void 0 || !"ABCDEFG".includes(step) || !Number.isInteger(alter)) {
        diagnostics.push(xmlDiagnostic("warning", "INVALID_TAB_TUNING", "MusicXML staff-tuning requires a valid line, step, octave, and integer alter", node));
        return [];
      }
      return [{ line, pitch: { step, alter, octave } }];
    }).sort((left, right) => left.line - right.line);
    if ((lines ?? 0) >= 6 || tuning.length > 0)
      return { notationKind: "tablature", ...tuning.length === 0 ? {} : { tuning: tuning.map(({ pitch }) => pitch) } };
    return { notationKind: "standard" };
  }
  return {};
}
function collectStaffNumbers(measures, diagnostics) {
  const values = /* @__PURE__ */ new Set([1]);
  for (const measure of measures) {
    const attributes = firstChild(measure, "attributes");
    const countNode = firstChild(attributes, "staves");
    if (countNode !== void 0) {
      const count = parsePositiveInteger(countNode.text.trim(), "INVALID_STAFF_COUNT", "MusicXML staves count must be a positive integer", countNode, diagnostics);
      if (count !== void 0) {
        if (count > 64)
          diagnostics.push(xmlDiagnostic("warning", "STAFF_COUNT_LIMITED", "MusicXML staves count exceeds the supported limit of 64", countNode));
        for (let index = 1; index <= Math.min(count, 64); index += 1)
          values.add(index);
      }
    }
    for (const note of children(measure, "note")) {
      const value = Number(childText(note, "staff") ?? "1");
      if (Number.isInteger(value) && value > 1 && value <= 64)
        values.add(value);
    }
  }
  return [...values].sort((left, right) => left - right);
}
function parseMeasure(node, partIndex, measureIndex, previousState, diagnostics, staffNumber = 1, parseAttributesNode = true, voiceHomeStaffNumbers = /* @__PURE__ */ new Map(), openHairpins = /* @__PURE__ */ new Map()) {
  const attributeNodes = children(node, "attributes");
  const firstNoteOffset = children(node, "note")[0]?.offset;
  if (staffNumber === 1) {
    for (const attributes of attributeNodes) {
      if (attributes !== attributeNodes[0] || firstNoteOffset !== void 0 && attributes.offset > firstNoteOffset) {
        diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_MID_MEASURE_ATTRIBUTES", "Attribute changes inside a measure cannot be represented by the measure-level model", attributes));
      }
    }
  }
  const state = parseAttributesNode ? parseAttributes(attributeNodes[0], previousState, diagnostics, staffNumber) : previousState;
  const measureId = `part-${partIndex + 1}-measure-${measureIndex + 1}`;
  const voices = /* @__PURE__ */ new Map();
  const directions = [];
  const navigationControls = [];
  const hairpins = [];
  const barlines = [];
  const chordSymbols = [];
  const pendingGraceNotes = /* @__PURE__ */ new Map();
  let eventIndex = 0;
  let directionIndex = 0;
  let currentTempo = state.tempo;
  let cursor = timingPosition(0, 1);
  const measureEnd = timingPosition(state.meter.beats, state.meter.beatUnit);
  for (const child2 of node.children) {
    if (child2.name === "direction") {
      if (staffNumber === 1) {
        warnUnsupportedChildren(child2, ["direction-type", "sound", "staff", "voice", "offset"], diagnostics, "UNSUPPORTED_DIRECTION_ELEMENT");
        if (Object.keys(child2.attributes).some((name) => name !== "placement"))
          diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_DIRECTION_ATTRIBUTE", "Unsupported <direction> attributes were ignored", child2));
        if (firstChild(child2, "voice") !== void 0)
          diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_DIRECTION_VOICE", "Direction voice placement is not represented by the measure-owned direction model", firstChild(child2, "voice") ?? child2));
      }
      const directionStaff = parseStaffNumber(child2, diagnostics);
      if (directionStaff !== staffNumber)
        continue;
      if (staffNumber === 1)
        for (const sound of children(child2, "sound")) {
          const allowed = /* @__PURE__ */ new Set(["tempo", "dacapo", "dalsegno", "tocoda", "fine", "segno", "coda"]);
          if (Object.keys(sound.attributes).some((name) => !allowed.has(name)))
            diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_SOUND_ATTRIBUTE", "Unsupported <sound> attributes were ignored", sound));
          const parseTargetControl = (name, kind) => {
            const value = attr(sound, name);
            if (value === void 0)
              return;
            if (value.trim().length === 0)
              diagnostics.push(xmlDiagnostic("warning", "INVALID_NAVIGATION_CONTROL", `MusicXML sound ${name} target must not be empty`, sound));
            else
              navigationControls.push({ kind, targetId: value.trim() });
          };
          const yesNo = (name, kind) => {
            const value = attr(sound, name);
            if (value === void 0)
              return;
            if (value === "yes" || value === "true")
              navigationControls.push({ kind });
            else if (value !== "no" && value !== "false")
              diagnostics.push(xmlDiagnostic("warning", "INVALID_NAVIGATION_CONTROL", `MusicXML sound ${name} must be yes or no`, sound));
          };
          yesNo("dacapo", "da-capo");
          parseTargetControl("dalsegno", "dal-segno");
          parseTargetControl("tocoda", "to-coda");
          yesNo("fine", "fine");
        }
      const tempo = parseTempo(child2, diagnostics);
      if (tempo !== void 0)
        currentTempo = tempo;
      const marks = parseDirectionMarks(child2, `${measureId}-direction-${directionIndex + 1}`, tempo, diagnostics);
      const sounds = children(child2, "sound");
      const targetLabels = { segno: sounds.map((sound) => attr(sound, "segno")).find((value) => value !== void 0), coda: sounds.map((sound) => attr(sound, "coda")).find((value) => value !== void 0) };
      for (let markIndex = 0; markIndex < marks.length; markIndex += 1) {
        const mark = marks[markIndex];
        if (mark?.kind === "navigation" && (mark.value === "segno" || mark.value === "coda")) {
          const targetId = targetLabels[mark.value];
          if (targetId !== void 0)
            marks[markIndex] = { ...mark, targetId };
        }
      }
      directions.push(...marks);
      const wedgeNodes = children(child2, "direction-type").flatMap((directionType) => children(directionType, "wedge"));
      if (wedgeNodes.length > 0) {
        let wedgePosition = cursor;
        const offsetNode = firstChild(child2, "offset");
        if (offsetNode !== void 0) {
          if (Object.keys(offsetNode.attributes).some((name) => name !== "sound"))
            diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_WEDGE_OFFSET_ATTRIBUTE", "Unsupported MusicXML wedge offset attributes were ignored", offsetNode));
          if (attr(offsetNode, "sound") === "yes")
            diagnostics.push(xmlDiagnostic("warning", "WEDGE_PLAYBACK_OFFSET_IGNORED", "Hairpin offsets are retained as visual positions only; playback offsets are not modeled", offsetNode));
          const offsetText = offsetNode.text.trim();
          const offsetTicks = Number(offsetText);
          const offsetDenominator = state.divisions * 4;
          const targetNumerator = cursor.numerator * offsetDenominator + offsetTicks * cursor.denominator;
          const targetDenominator = cursor.denominator * offsetDenominator;
          if (offsetText.length === 0 || !Number.isSafeInteger(offsetTicks) || !Number.isSafeInteger(targetNumerator) || !Number.isSafeInteger(targetDenominator)) {
            diagnostics.push(xmlDiagnostic("warning", "INVALID_WEDGE_OFFSET", "MusicXML wedge offset must resolve to a safe integer division count", offsetNode));
            wedgePosition = void 0;
          } else if (targetNumerator < 0) {
            diagnostics.push(xmlDiagnostic("warning", "WEDGE_POSITION_OUTSIDE_MEASURE", "MusicXML wedge offset places a hairpin endpoint before its measure; wedge ignored", offsetNode));
            wedgePosition = void 0;
          } else {
            const candidate = timingPosition(targetNumerator, targetDenominator);
            if (compareTimingPositions(candidate, measureEnd) > 0) {
              diagnostics.push(xmlDiagnostic("warning", "WEDGE_POSITION_OUTSIDE_MEASURE", "MusicXML wedge offset places a hairpin endpoint after its measure; wedge ignored", offsetNode));
              wedgePosition = void 0;
            } else
              wedgePosition = candidate;
          }
        }
        if (wedgePosition !== void 0)
          for (const wedge of wedgeNodes) {
            if (Object.keys(wedge.attributes).some((name) => name !== "type" && name !== "number"))
              diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_WEDGE_ATTRIBUTE", "MusicXML wedge formatting attributes are not represented by the hairpin model", wedge));
            const type = attr(wedge, "type");
            const numberText2 = attr(wedge, "number");
            const number = numberText2 === void 0 ? 1 : Number(numberText2);
            if (!Number.isSafeInteger(number) || number < 1) {
              diagnostics.push(xmlDiagnostic("warning", "INVALID_WEDGE_NUMBER", "MusicXML wedge number must be a positive integer; wedge ignored", wedge));
              continue;
            }
            const placementValue = attr(child2, "placement");
            const placement = placementValue === "above" || placementValue === "below" ? placementValue : void 0;
            if (type === "crescendo" || type === "diminuendo") {
              if (openHairpins.has(number)) {
                diagnostics.push(xmlDiagnostic("warning", "DUPLICATE_WEDGE_START", `Wedge number ${number} already has an open start; later start ignored`, wedge));
                continue;
              }
              const id = `${measureId}-hairpin-${hairpins.length + openHairpins.size + 1}`;
              openHairpins.set(number, { type, startPosition: wedgePosition, ...placement === void 0 ? {} : { placement }, id, measureId, node: wedge });
            } else if (type === "stop") {
              const start = openHairpins.get(number);
              if (start === void 0) {
                diagnostics.push(xmlDiagnostic("warning", "UNMATCHED_WEDGE_STOP", `Wedge stop number ${number} has no matching start in measure ${measureId}`, wedge));
                continue;
              }
              openHairpins.delete(number);
              if (start.measureId === measureId && compareTimingPositions(wedgePosition, start.startPosition) <= 0) {
                diagnostics.push(xmlDiagnostic("warning", "INVALID_WEDGE_SPAN", `Wedge number ${number} stop must follow its start`, wedge));
                continue;
              }
              hairpins.push({ id: start.id, number, type: start.type, startPosition: start.startPosition, endPosition: wedgePosition, ...start.measureId === measureId ? {} : { startMeasureId: `${start.measureId}-staff-${staffNumber}` }, ...start.placement === void 0 ? {} : { placement: start.placement } });
            } else {
              diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_WEDGE_TYPE", `MusicXML wedge type '${type ?? "missing"}' is not supported; expected crescendo, diminuendo, or stop`, wedge));
            }
            if (wedge.children.length > 0 || wedge.text.trim().length > 0)
              diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_WEDGE_CONTENT", "MusicXML wedge content is not represented", wedge));
          }
      }
      directionIndex += 1;
      continue;
    }
    if (child2.name === "barline") {
      barlines.push(...parseBarline(child2, diagnostics));
      continue;
    }
    if (child2.name === "harmony") {
      const harmonyStaff = parseStaffNumber(child2, diagnostics);
      if (harmonyStaff === staffNumber) {
        const symbol = parseHarmony(child2, state.divisions, `${measureId}-harmony-${chordSymbols.length + 1}`, cursor, staffNumber, diagnostics);
        if (symbol !== void 0)
          chordSymbols.push(symbol);
      }
      continue;
    }
    if (child2.name !== "note") {
      if (child2.name === "backup" || child2.name === "forward") {
        const shift = parseShiftDuration(child2, state.divisions, staffNumber === 1 ? diagnostics : []);
        if (shift !== void 0) {
          const nextCursor = child2.name === "backup" ? subtractTimingPositions(cursor, shift) : addTimingPositions(cursor, shift);
          if (nextCursor === null) {
            if (staffNumber === 1)
              diagnostics.push(xmlDiagnostic("warning", "NEGATIVE_TIME_CURSOR", `<${child2.name}> moves the staff cursor before measure start`, child2));
            cursor = timingPosition(0, 1);
          } else if (child2.name === "forward" && compareTimingPositions(nextCursor, measureEnd) > 0) {
            if (staffNumber === 1)
              diagnostics.push(xmlDiagnostic("warning", "TIME_CURSOR_EXCEEDS_MEASURE", "<forward> moves the staff cursor beyond the measure boundary; cursor clamped", child2));
            cursor = measureEnd;
          } else
            cursor = nextCursor;
        }
      } else if (child2.name !== "attributes") {
        diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_MEASURE_ELEMENT", `Unsupported measure element <${child2.name}>`, child2));
      }
      continue;
    }
    const noteStaff = parseStaffNumber(child2, diagnostics);
    const isTargetStaff = noteStaff === staffNumber;
    const voiceId = childText(child2, "voice") || "1";
    if (hasChild(child2, "grace")) {
      if (isTargetStaff) {
        const graceNote = parseGraceNote(child2, state.divisions, diagnostics);
        if (graceNote !== void 0)
          pendingGraceNotes.set(voiceId, [...pendingGraceNotes.get(voiceId) ?? [], graceNote]);
      }
      continue;
    }
    const parsedEvent = parseNote(child2, state.divisions, `${measureId}-staff-${staffNumber}-event-${eventIndex + 1}`, cursor, isTargetStaff ? diagnostics : []);
    if (!isTargetStaff) {
      if (parsedEvent !== null && !hasChild(child2, "chord"))
        cursor = addTimingPositions(cursor, effectiveTimingDuration(parsedEvent.duration, parsedEvent.tuplet));
      continue;
    }
    eventIndex += 1;
    if (parsedEvent === null)
      continue;
    let event = parsedEvent;
    const voiceHomeStaffNumber = voiceHomeStaffNumbers.get(voiceId) ?? staffNumber;
    if ((event.kind === "note" || event.kind === "chord") && staffNumber !== voiceHomeStaffNumber) {
      event = { ...event, crossStaffFrom: voiceHomeStaffNumber };
    }
    const attachedGraceNotes = pendingGraceNotes.get(voiceId) ?? [];
    if (attachedGraceNotes.length > 0) {
      pendingGraceNotes.delete(voiceId);
      if (event.kind === "rest")
        diagnostics.push(xmlDiagnostic("warning", "GRACE_NOTE_WITHOUT_PITCHED_PRINCIPAL", "Grace notes before a rest cannot be attached and were omitted", child2));
      else if (event.kind === "note" || event.kind === "chord")
        event = { ...event, graceNotes: [...attachedGraceNotes, ...event.graceNotes ?? []] };
      else
        diagnostics.push(xmlDiagnostic("warning", "GRACE_NOTE_WITHOUT_PITCHED_PRINCIPAL", "Grace notes before an unpitched percussion event cannot be attached and were omitted", child2));
    }
    const events = voices.get(voiceId) ?? [];
    if (hasChild(child2, "chord") && events.length > 0) {
      const previous = events[events.length - 1];
      if (previous !== void 0 && event.kind === "note" && chordToneMetadataDiffers(previous, event))
        diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_CHORD_TONE_METADATA", "Chord-tone-specific articulation, lyric, or text metadata cannot be represented independently", child2));
      const merged = previous === void 0 ? null : mergeChord(previous, event);
      if (merged !== null)
        events[events.length - 1] = merged;
      else {
        diagnostics.push(xmlDiagnostic("warning", "CHORD_DURATION_MISMATCH", "Chord note does not match the preceding event's duration or tuplet; retained as a separate note", child2));
        events.push(event);
      }
    } else {
      events.push(event);
    }
    if (!hasChild(child2, "chord")) {
      cursor = addTimingPositions(cursor, effectiveTimingDuration(event.duration, event.tuplet));
    }
    voices.set(voiceId, events);
  }
  for (const [voiceId, graceNotes] of pendingGraceNotes)
    if (graceNotes.length > 0)
      diagnostics.push(xmlDiagnostic("warning", "GRACE_NOTE_WITHOUT_PRINCIPAL", `Grace notes in voice ${voiceId} have no following principal note and were omitted`, node));
  const voiceEntries = [...voices.entries()].map(([voiceId, events]) => ({ id: `${measureId}-staff-${staffNumber}-${voiceId}`, events }));
  if (voiceEntries.length === 0)
    voiceEntries.push({ id: `${measureId}-staff-${staffNumber}-1`, events: [] });
  return {
    state: currentTempo === void 0 ? { divisions: state.divisions, meter: state.meter, clef: state.clef, keySignature: state.keySignature } : { ...state, tempo: currentTempo },
    measure: {
      id: `${measureId}-staff-${staffNumber}`,
      number: parseMeasureNumber(node, measureIndex + 1, diagnostics),
      meter: state.meter,
      clef: state.clef,
      keySignature: state.keySignature,
      ...currentTempo === void 0 ? {} : { tempo: currentTempo },
      ...directions.length === 0 ? {} : { directions },
      ...navigationControls.length === 0 ? {} : { navigationControls },
      ...hairpins.length === 0 ? {} : { hairpins },
      ...barlines.length === 0 ? {} : { barlines },
      ...chordSymbols.length === 0 ? {} : { chordSymbols },
      voices: voiceEntries
    }
  };
}
function parseHarmony(node, divisions, id, cursor, staffNumber, diagnostics) {
  warnUnsupportedChildren(node, ["root", "kind", "degree", "bass", "offset", "staff"], diagnostics, "UNSUPPORTED_CHORD_SYMBOL_ELEMENT");
  if (Object.keys(node.attributes).length > 0)
    diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_CHORD_SYMBOL_ATTRIBUTE", "Harmony attributes are not represented by the semantic chord-symbol model", node));
  const root = firstChild(node, "root");
  const rootStep = childText(root, "root-step");
  const qualityNode = firstChild(node, "kind");
  const quality = qualityNode?.text.trim();
  if (qualityNode !== void 0 && Object.keys(qualityNode.attributes).length > 0)
    diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_CHORD_SYMBOL_KIND_ATTRIBUTE", "Harmony kind formatting attributes are not represented by the semantic chord-symbol model", qualityNode));
  const validStep = (step) => step !== void 0 && "ABCDEFG".includes(step);
  if (!validStep(rootStep) || quality === void 0 || quality.length === 0) {
    diagnostics.push(xmlDiagnostic("warning", "INVALID_CHORD_SYMBOL", "Harmony requires a valid root-step and non-empty kind", node));
    return void 0;
  }
  const rootAlter = numericAlter(childText(root, "root-alter"), root ?? node, diagnostics);
  const bassNode = firstChild(node, "bass");
  const bassStep = childText(bassNode, "bass-step");
  if (bassStep !== void 0 && !validStep(bassStep))
    diagnostics.push(xmlDiagnostic("warning", "INVALID_CHORD_SYMBOL_BASS", "Harmony bass-step must be A through G", bassNode ?? node));
  const bassAlter = bassNode === void 0 ? 0 : numericAlter(childText(bassNode, "bass-alter"), bassNode, diagnostics);
  const alterations = children(node, "degree").flatMap((degree) => {
    if (Object.keys(degree.attributes).length > 0)
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_CHORD_SYMBOL_DEGREE_ATTRIBUTE", "Harmony degree attributes are not represented by the semantic chord-symbol model", degree));
    const degreeValue = Number(childText(degree, "degree-value"));
    const alter = Number(childText(degree, "degree-alter"));
    if (!Number.isInteger(degreeValue) || degreeValue < 1 || degreeValue > 13 || !Number.isFinite(alter)) {
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_CHORD_SYMBOL_DEGREE", "Harmony degree must have an integer value from 1 to 13 and a finite alteration", degree));
      return [];
    }
    const degreeType = childText(degree, "degree-type");
    if (degreeType !== void 0 && !["alter", "add", "subtract"].includes(degreeType)) {
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_CHORD_SYMBOL_DEGREE_TYPE", `Harmony degree type ${degreeType} is unsupported`, degree));
      return [];
    }
    return [{ degree: degreeValue, alter, ...degreeType === void 0 || degreeType === "alter" ? {} : { type: degreeType } }];
  });
  let onsetPosition = cursor;
  const offsetNode = firstChild(node, "offset");
  if (offsetNode !== void 0) {
    if (Object.keys(offsetNode.attributes).length > 0)
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_CHORD_SYMBOL_OFFSET_ATTRIBUTE", "Harmony offset attributes are not represented by the semantic chord-symbol model", offsetNode));
    const offset = Number(offsetNode.text.trim());
    if (!Number.isSafeInteger(offset))
      diagnostics.push(xmlDiagnostic("warning", "INVALID_CHORD_SYMBOL_OFFSET", "Harmony offset must be an integer MusicXML duration", offsetNode));
    else {
      const shift = duration(Math.abs(offset), divisions * 4);
      const position = timingPosition(shift.numerator, shift.denominator);
      onsetPosition = offset < 0 ? subtractTimingPositions(cursor, position) ?? timingPosition(0, 1) : addTimingPositions(cursor, position);
    }
  }
  if (rootAlter === void 0 || bassAlter === void 0)
    return void 0;
  return {
    id,
    onsetPosition,
    staffNumber,
    root: { step: rootStep, alter: rootAlter },
    quality,
    ...alterations.length === 0 ? {} : { alterations },
    ...validStep(bassStep) ? { bass: { step: bassStep, alter: bassAlter } } : {}
  };
}
function numericAlter(text3, node, diagnostics) {
  if (text3 === void 0)
    return 0;
  const value = Number(text3);
  if (!Number.isFinite(value)) {
    diagnostics.push(xmlDiagnostic("warning", "INVALID_CHORD_SYMBOL_ALTER", "Chord-symbol alteration must be finite", node));
    return void 0;
  }
  return value;
}
function parseBarline(node, diagnostics) {
  warnUnsupportedChildren(node, ["repeat", "ending"], diagnostics, "UNSUPPORTED_BARLINE_ELEMENT");
  if (Object.keys(node.attributes).some((name) => name !== "location"))
    diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_BARLINE_ATTRIBUTE", "Unsupported barline attributes were ignored", node));
  const locationValue = attr(node, "location") ?? "right";
  const location2 = locationValue === "left" || locationValue === "middle" || locationValue === "right" ? locationValue : "right";
  if (location2 !== locationValue)
    diagnostics.push(xmlDiagnostic("warning", "INVALID_BARLINE_LOCATION", "Barline location must be left, middle, or right; right used", node));
  const marks = [];
  for (const repeat of children(node, "repeat")) {
    if (Object.keys(repeat.attributes).some((name) => name !== "direction" && name !== "times"))
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_REPEAT_ATTRIBUTE", "Unsupported repeat attributes were ignored", repeat));
    const direction = attr(repeat, "direction");
    if (direction !== "forward" && direction !== "backward") {
      diagnostics.push(xmlDiagnostic("warning", "INVALID_REPEAT_DIRECTION", "Repeat direction must be forward or backward", repeat));
      continue;
    }
    const timesText = attr(repeat, "times");
    const times = timesText === void 0 ? void 0 : parsePositiveInteger(timesText, "INVALID_REPEAT_TIMES", "Repeat times must be a positive integer", repeat, diagnostics);
    marks.push({ location: location2, repeat: { direction, ...times === void 0 ? {} : { times } } });
  }
  for (const ending of children(node, "ending")) {
    if (Object.keys(ending.attributes).some((name) => name !== "number" && name !== "type"))
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_ENDING_ATTRIBUTE", "Unsupported ending attributes were ignored", ending));
    const number = attr(ending, "number");
    const type = attr(ending, "type");
    if (number === void 0 || number.trim().length === 0 || type !== "start" && type !== "stop" && type !== "discontinue") {
      diagnostics.push(xmlDiagnostic("warning", "INVALID_ENDING_MARK", "Ending requires a number and start, stop, or discontinue type", ending));
      continue;
    }
    marks.push({ location: location2, ending: { number, type } });
  }
  return marks;
}
function parseStaffNumber(node, diagnostics) {
  const value = childText(node, "staff");
  if (value === void 0)
    return 1;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    diagnostics.push(xmlDiagnostic("warning", "INVALID_STAFF", "Note staff must be a positive integer; staff 1 used", node));
    return 1;
  }
  return parsed;
}
function parseShiftDuration(node, divisions, diagnostics) {
  const ticks = parsePositiveInteger(childText(node, "duration") ?? "", "INVALID_TIME_SHIFT", "Time-shift duration must be a positive integer", node, diagnostics);
  if (ticks === void 0)
    return void 0;
  try {
    const shift = duration(ticks, divisions * 4);
    return timingPosition(shift.numerator, shift.denominator);
  } catch (error) {
    diagnostics.push(xmlDiagnostic("error", "INVALID_TIME_SHIFT", errorMessage(error), node));
    return void 0;
  }
}
function staffAttribute(node, name, staffNumber) {
  const candidates = children(node, name);
  const numbered = candidates.find((candidate) => attr(candidate, "number") === String(staffNumber));
  if (numbered !== void 0)
    return numbered;
  if (candidates.length === 1 && attr(candidates[0], "number") === void 0)
    return candidates[0];
  if (staffNumber === 1)
    return candidates.find((candidate) => attr(candidate, "number") === void 0);
  return void 0;
}
function parseAttributes(node, previous, diagnostics, staffNumber) {
  if (node === void 0)
    return previous;
  let divisions = previous.divisions;
  const divisionsText = childText(node, "divisions");
  if (divisionsText !== void 0) {
    const parsed = parsePositiveInteger(divisionsText, "INVALID_DIVISIONS", "MusicXML divisions must be a positive integer", node, diagnostics);
    if (parsed !== void 0)
      divisions = parsed;
  }
  let meter = previous.meter;
  const time = staffAttribute(node, "time", staffNumber);
  if (time !== void 0) {
    warnUnsupportedChildren(time, ["beats", "beat-type"], diagnostics, "UNSUPPORTED_TIME_ELEMENT");
    const beats = parsePositiveInteger(childText(time, "beats") ?? "", "INVALID_METER", "Time beats must be a positive integer", time, diagnostics);
    const beatUnit = parsePositiveInteger(childText(time, "beat-type") ?? "", "INVALID_METER", "Time beat-type must be a positive integer", time, diagnostics);
    if (beats !== void 0 && beatUnit !== void 0)
      meter = { beats, beatUnit };
  }
  let keySignature = previous.keySignature;
  const key = staffAttribute(node, "key", staffNumber);
  if (key !== void 0) {
    warnUnsupportedChildren(key, ["fifths", "mode"], diagnostics, "UNSUPPORTED_KEY_ELEMENT");
    const fifths = parseInteger(childText(key, "fifths") ?? "", "INVALID_KEY_SIGNATURE", "Key fifths must be an integer", key, diagnostics);
    const mode = childText(key, "mode") ?? "major";
    const percussionClef = previous.clef.sign === "percussion" || childText(staffAttribute(node, "clef", staffNumber), "sign") === "percussion";
    if (fifths !== void 0 && (mode === "major" || mode === "minor" || mode === "none" && percussionClef))
      keySignature = { fifths, mode };
    else if (mode !== "major" && mode !== "minor")
      diagnostics.push(xmlDiagnostic("error", "INVALID_KEY_SIGNATURE", percussionClef ? "Key mode must be major, minor, or none for percussion" : "Key mode must be major or minor", key));
  }
  let clef = previous.clef;
  warnUnsupportedChildren(node, ["divisions", "key", "time", "clef", "staves", "transpose", "staff-details"], diagnostics, "UNSUPPORTED_ATTRIBUTE_ELEMENT");
  const clefNode = staffAttribute(node, "clef", staffNumber);
  if (clefNode !== void 0) {
    warnUnsupportedChildren(clefNode, ["sign", "line", "clef-octave-change"], diagnostics, "UNSUPPORTED_CLEF_ELEMENT");
    const sign = childText(clefNode, "sign");
    const line = childText(clefNode, "line");
    const mapped = mapClef(sign, line, clefNode, diagnostics);
    if (mapped !== void 0)
      clef = mapped;
  }
  return previous.tempo === void 0 ? { divisions, meter, clef, keySignature } : { divisions, meter, clef, keySignature, tempo: previous.tempo };
}
function parseGraceNote(node, divisions, diagnostics) {
  if (Object.keys(node.attributes).length > 0)
    diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_GRACE_NOTE_ATTRIBUTE", "Grace-note event attributes are not represented", node));
  warnUnsupportedChildren(node, ["grace", "pitch", "voice", "staff"], diagnostics, "UNSUPPORTED_GRACE_NOTE_ELEMENT");
  const grace = firstChild(node, "grace");
  if (grace === void 0)
    return void 0;
  const supportedAttributes = /* @__PURE__ */ new Set(["slash", "steal-time-previous", "steal-time-following", "make-time"]);
  if (Object.keys(grace.attributes).some((name) => !supportedAttributes.has(name)))
    diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_GRACE_TIMING_ATTRIBUTE", "Grace-note attributes other than slash, steal-time-previous, steal-time-following and make-time are not represented", grace));
  const slashValue = attr(grace, "slash");
  const slash = slashValue === "yes" ? true : slashValue === "no" ? false : void 0;
  if (slashValue !== void 0 && slash === void 0)
    diagnostics.push(xmlDiagnostic("warning", "INVALID_GRACE_NOTE_SLASH", "Grace-note slash must be yes or no", grace));
  const stealTimePrevious = parseGracePercentage(attr(grace, "steal-time-previous"), "steal-time-previous", grace, diagnostics);
  const stealTimeFollowing = parseGracePercentage(attr(grace, "steal-time-following"), "steal-time-following", grace, diagnostics);
  const makeTimeText = attr(grace, "make-time");
  const makeTimeTicks = makeTimeText === void 0 ? void 0 : parseInteger(makeTimeText, "INVALID_GRACE_MAKE_TIME", "Grace-note make-time must be a positive integer duration", grace, diagnostics);
  if (makeTimeTicks !== void 0 && makeTimeTicks <= 0)
    diagnostics.push(xmlDiagnostic("warning", "INVALID_GRACE_MAKE_TIME", "Grace-note make-time must be a positive integer duration", grace));
  const makeTime = makeTimeTicks === void 0 || makeTimeTicks <= 0 ? void 0 : duration(makeTimeTicks, divisions * 4);
  const pitchNode = firstChild(node, "pitch");
  if (pitchNode === void 0) {
    diagnostics.push(xmlDiagnostic("error", "MISSING_GRACE_NOTE_PITCH", "Grace note must contain pitch", node));
    return void 0;
  }
  const pitch = parsePitch(pitchNode, diagnostics);
  return pitch === null ? void 0 : {
    pitch,
    ...slash === void 0 ? {} : { slash },
    ...stealTimePrevious === void 0 ? {} : { stealTimePrevious },
    ...stealTimeFollowing === void 0 ? {} : { stealTimeFollowing },
    ...makeTime === void 0 ? {} : { makeTime }
  };
}
function parseGracePercentage(value, attribute, node, diagnostics) {
  if (value === void 0)
    return void 0;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
    diagnostics.push(xmlDiagnostic("warning", "INVALID_GRACE_STEAL_PERCENTAGE", `Grace-note ${attribute} must be a finite percentage from 0 to 100`, node));
    return void 0;
  }
  return parsed;
}
function parseNote(node, divisions, id, onsetPosition, diagnostics) {
  if (Object.keys(node.attributes).length > 0)
    diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_NOTE_ATTRIBUTE", "MusicXML note attributes are not represented by the semantic event model", node));
  warnUnsupportedChildren(node, ["chord", "pitch", "unpitched", "instrument", "rest", "duration", "voice", "staff", "tie", "beam", "notations", "lyric", "text", "type", "dot"], diagnostics, "UNSUPPORTED_NOTE_ELEMENT");
  const tieNodes = children(node, "tie");
  for (const tie of tieNodes) {
    const type = attr(tie, "type");
    if (type !== "start" && type !== "stop")
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_TIE_TYPE", `Tie type ${type ?? "(missing)"} is not represented`, tie));
    if (Object.keys(tie.attributes).some((name) => name !== "type"))
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_TIE_ATTRIBUTE", "Unsupported <tie> attributes were ignored", tie));
  }
  const visualTies = children(node, "notations").flatMap((notations) => {
    warnUnsupportedChildren(notations, ["tuplet", "articulations", "tied", "technical"], diagnostics, "UNSUPPORTED_NOTATION");
    return children(notations, "tied");
  });
  for (const tied of visualTies) {
    const type = attr(tied, "type");
    if (type !== "start" && type !== "stop")
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_TIE_TYPE", `Visual tie type ${type ?? "(missing)"} is not represented`, tied));
    if (Object.keys(tied.attributes).some((name) => name !== "type"))
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_TIE_ATTRIBUTE", "Unsupported <tied> attributes were ignored", tied));
    if ((type === "start" || type === "stop") && !tieNodes.some((tie) => attr(tie, "type") === type))
      diagnostics.push(xmlDiagnostic("warning", "UNMATCHED_VISUAL_TIE", `Visual tie ${type} has no matching sound tie and cannot be represented independently`, tied));
  }
  const durationText = childText(node, "duration");
  const ticks = parsePositiveInteger(durationText ?? "", "INVALID_NOTE_DURATION", "Note duration must be a positive integer", node, diagnostics);
  if (ticks === void 0)
    return null;
  let writtenDuration;
  try {
    writtenDuration = duration(ticks, divisions * 4);
  } catch (error) {
    diagnostics.push(xmlDiagnostic("error", "INVALID_NOTE_DURATION", errorMessage(error), node));
    return null;
  }
  const typeNode = firstChild(node, "type");
  const typeDuration = typeDurationValue(typeNode?.text.trim());
  const displayFields = [
    ...children(node, "dot").length === 0 ? [] : ["dot"],
    ...firstChild(node, "accidental") === void 0 ? [] : ["accidental"],
    ...firstChild(node, "notehead") === void 0 ? [] : ["notehead"],
    ...typeNode !== void 0 && (typeDuration === void 0 || typeDuration.numerator !== writtenDuration.numerator || typeDuration.denominator !== writtenDuration.denominator) ? ["type"] : []
  ];
  if (displayFields.length > 0) {
    diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_NOTE_DISPLAY", `MusicXML note display fields are not represented by the semantic event model: ${displayFields.join(", ")}`, firstChild(node, displayFields[0] ?? "type") ?? node));
  }
  const tuplet = parseTuplet(node, diagnostics);
  const tieStart = children(node, "tie").some((tie) => attr(tie, "type") === "start");
  const tieStop = children(node, "tie").some((tie) => attr(tie, "type") === "stop");
  const common = {
    id,
    duration: writtenDuration,
    onset: timingPositionValue(onsetPosition),
    onsetPosition,
    ...tuplet === void 0 ? {} : { tuplet }
  };
  const articulationData = parseArticulations(node, diagnostics);
  const articulations = articulationData.values;
  const stringTechniques = parseStringTechniques(node, diagnostics);
  const tablature = parseTablaturePosition(node, diagnostics);
  const lyrics = children(node, "lyric").flatMap((lyric) => children(lyric, "text").map((textNode) => textNode.text.trim())).filter((value) => value.length > 0);
  const lyricSyllables = parseLyricSyllables(node, diagnostics);
  const beamMarkers = parseBeamMarkers(node, diagnostics);
  const text3 = childText(node, "text");
  const rest = firstChild(node, "rest");
  if (rest !== void 0) {
    warnUnsupportedChildren(rest, [], diagnostics, "UNSUPPORTED_REST_ELEMENT");
    if (Object.keys(rest.attributes).length > 0)
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_REST_ATTRIBUTE", "MusicXML rest attributes are not represented by the semantic rest model", rest));
    if (articulations.length > 0 || stringTechniques.length > 0 || articulationData.placement !== void 0 || lyrics.length > 0 || text3 !== void 0 && text3.length > 0)
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_REST_METADATA", "Articulation, string-technique, lyric, or text metadata on rests is not represented by the semantic rest model", node));
    if (tieStart || tieStop)
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_REST_TIE", "Tie markers on a rest are unsupported and were ignored", node));
    return { kind: "rest", ...common, ...beamMarkers.length === 0 ? {} : { beamMarkers } };
  }
  const unpitched = firstChild(node, "unpitched");
  if (unpitched !== void 0) {
    warnUnsupportedChildren(unpitched, ["display-step", "display-octave"], diagnostics, "UNSUPPORTED_UNPITCHED_ELEMENT");
    const displayStep = childText(unpitched, "display-step");
    const displayOctaveText = childText(unpitched, "display-octave");
    const displayOctave = displayOctaveText === void 0 ? void 0 : parseInteger(displayOctaveText, "INVALID_UNPITCHED_DISPLAY_OCTAVE", "Unpitched display octave must be an integer", unpitched, diagnostics);
    if (displayStep !== "A" && displayStep !== "B" && displayStep !== "C" && displayStep !== "D" && displayStep !== "E" && displayStep !== "F" && displayStep !== "G") {
      diagnostics.push(xmlDiagnostic("error", "INVALID_UNPITCHED_DISPLAY_STEP", "Unpitched display-step must be A through G", unpitched));
      return null;
    }
    if (displayOctave === void 0) {
      diagnostics.push(xmlDiagnostic("error", "MISSING_UNPITCHED_DISPLAY_OCTAVE", "Unpitched note requires display-octave", unpitched));
      return null;
    }
    if (lyrics.length > 0 || lyricSyllables.length > 0 || text3 !== void 0 || stringTechniques.length > 0)
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_UNPITCHED_NOTE_METADATA", "Lyrics, text, and string techniques on unpitched notes are not represented", node));
    const instrumentId = attr(firstChild(node, "instrument"), "id");
    if (instrumentId !== void 0 && instrumentId.trim().length === 0)
      diagnostics.push(xmlDiagnostic("warning", "INVALID_PERCUSSION_INSTRUMENT_ID", "Instrument id must not be empty", firstChild(node, "instrument") ?? node));
    return {
      kind: "unpitched",
      ...common,
      displayStep,
      displayOctave,
      ...instrumentId === void 0 || instrumentId.trim().length === 0 ? {} : { instrumentId },
      ...articulations.length === 0 ? {} : { articulations },
      ...articulationData.placement === void 0 ? {} : { articulationPlacement: articulationData.placement }
    };
  }
  const pitchNode = firstChild(node, "pitch");
  if (pitchNode === void 0) {
    diagnostics.push(xmlDiagnostic("error", "MISSING_NOTE_PITCH", "A non-rest note must contain pitch", node));
    return null;
  }
  const pitch = parsePitch(pitchNode, diagnostics);
  if (pitch === null)
    return null;
  return {
    kind: "note",
    ...common,
    pitch,
    ...beamMarkers.length === 0 ? {} : { beamMarkers },
    ...tieStart ? { tieStart: true } : {},
    ...tieStop ? { tieStop: true } : {},
    ...articulations.length === 0 ? {} : { articulations },
    ...articulationData.placement === void 0 ? {} : { articulationPlacement: articulationData.placement },
    ...stringTechniques.length === 0 ? {} : { stringTechniques },
    ...lyrics.length === 0 ? {} : { lyrics },
    ...lyricSyllables.length === 0 ? {} : { lyricSyllables },
    ...text3 === void 0 || text3.length === 0 ? {} : { text: text3 },
    ...tablature === void 0 ? {} : { tablature }
  };
}
function parseTablaturePosition(node, diagnostics) {
  const technical = children(node, "notations").flatMap((notations) => children(notations, "technical"))[0];
  if (technical === void 0)
    return void 0;
  warnUnsupportedChildren(technical, ["string", "fret", "hammer-on", "pull-off", "slide", "bend", "up-bow", "down-bow", "harmonic", "snap-pizzicato", "open-string"], diagnostics, "UNSUPPORTED_TAB_TECHNICAL");
  const stringText = childText(technical, "string");
  const fretText = childText(technical, "fret");
  if (stringText === void 0 && fretText === void 0)
    return void 0;
  const string = stringText === void 0 ? void 0 : Number(stringText);
  const fret = fretText === void 0 ? void 0 : Number(fretText);
  if (string === void 0 || fret === void 0 || !Number.isInteger(string) || string < 1 || !Number.isInteger(fret) || fret < 0) {
    diagnostics.push(xmlDiagnostic("warning", "INVALID_TAB_POSITION", "Tablature technical data requires a positive string and non-negative fret", technical));
    return void 0;
  }
  const techniques = ["hammer-on", "pull-off", "slide", "bend"].filter((name) => firstChild(technical, name) !== void 0);
  return { string, fret, ...techniques.length === 0 ? {} : { techniques } };
}
function parseBeamMarkers(node, diagnostics) {
  return children(node, "beam").flatMap((beam) => {
    if (Object.keys(beam.attributes).some((name) => name !== "number"))
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_BEAM_ATTRIBUTE", "Unsupported MusicXML beam attributes were ignored", beam));
    const numberText2 = attr(beam, "number") ?? "1";
    const number = Number(numberText2);
    const value = beam.text.trim();
    if (!Number.isInteger(number) || number <= 0 || !["begin", "continue", "end", "forward hook", "backward hook"].includes(value)) {
      diagnostics.push(xmlDiagnostic("warning", "INVALID_BEAM_MARKER", "MusicXML beam requires a positive number and a supported beam value", beam));
      return [];
    }
    return [{ number, value }];
  });
}
function parseLyricSyllables(node, diagnostics) {
  const result2 = [];
  for (const lyric of children(node, "lyric")) {
    warnUnsupportedChildren(lyric, ["syllabic", "text", "elision", "extend"], diagnostics, "UNSUPPORTED_LYRIC_ELEMENT");
    if (Object.keys(lyric.attributes).some((name) => name !== "number"))
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_LYRIC_ATTRIBUTE", "Unsupported MusicXML lyric attributes were ignored", lyric));
    const verse = attr(lyric, "number") ?? "1";
    const text3 = children(lyric, "text").map((textNode) => textNode.text.trim()).join("");
    if (text3.length === 0) {
      diagnostics.push(xmlDiagnostic("warning", "EMPTY_LYRIC_TEXT", "Lyric text is empty and was not represented", lyric));
      continue;
    }
    const syllabicValue = childText(lyric, "syllabic");
    const syllabic = syllabicValue === "single" || syllabicValue === "begin" || syllabicValue === "middle" || syllabicValue === "end" ? syllabicValue : void 0;
    if (syllabicValue !== void 0 && syllabic === void 0)
      diagnostics.push(xmlDiagnostic("warning", "INVALID_LYRIC_SYLLABIC", `Unsupported syllabic value ${syllabicValue}`, firstChild(lyric, "syllabic") ?? lyric));
    const elision = childText(lyric, "elision");
    const extendNode = firstChild(lyric, "extend");
    const extendValue = attr(extendNode, "type");
    const extend = extendValue === "start" || extendValue === "continue" || extendValue === "stop" ? extendValue : void 0;
    if (extendNode !== void 0 && extendValue !== void 0 && extend === void 0)
      diagnostics.push(xmlDiagnostic("warning", "INVALID_LYRIC_EXTEND", `Unsupported lyric extension type ${extendValue}`, extendNode));
    if (extendNode !== void 0 && Object.keys(extendNode.attributes).some((name) => name !== "type"))
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_LYRIC_EXTEND_ATTRIBUTE", "Unsupported lyric extension attributes were ignored", extendNode));
    result2.push({ verse, text: text3, ...syllabic === void 0 ? {} : { syllabic }, ...elision === void 0 ? {} : { elision }, ...extend === void 0 ? {} : { extend } });
  }
  return result2;
}
function parseDirectionMarks(node, idPrefix, tempo, diagnostics) {
  const marks = [];
  const placement = attr(node, "placement");
  const normalizedPlacement = placement === "above" || placement === "below" ? placement : void 0;
  if (placement !== void 0 && normalizedPlacement === void 0)
    diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_DIRECTION_PLACEMENT", `Direction placement ${placement} is not represented`, node));
  if (tempo !== void 0)
    marks.push({ id: `${idPrefix}-tempo`, kind: "tempo", value: String(tempo.beatsPerMinute), ...normalizedPlacement === void 0 ? {} : { placement: normalizedPlacement } });
  for (const directionType of children(node, "direction-type")) {
    warnUnsupportedChildren(directionType, ["dynamics", "words", "metronome", "segno", "coda", "wedge"], diagnostics, "UNSUPPORTED_DIRECTION_TYPE");
    for (const name of ["segno", "coda"])
      for (const [index, symbol] of children(directionType, name).entries()) {
        if (symbol.children.length > 0 || symbol.text.trim().length > 0)
          diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_NAVIGATION_MARK_CONTENT", `MusicXML ${name} mark content is not represented`, symbol));
        marks.push({ id: `${idPrefix}-${name}-${index + 1}`, kind: "navigation", value: name, ...normalizedPlacement === void 0 ? {} : { placement: normalizedPlacement } });
      }
    for (const dynamics of children(directionType, "dynamics")) {
      if (Object.keys(dynamics.attributes).length > 0)
        diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_DYNAMICS_ATTRIBUTE", "MusicXML dynamics formatting attributes are not represented by the semantic dynamic model", dynamics));
      for (const dynamic of dynamics.children) {
        if (dynamic.name.trim().length === 0) {
          diagnostics.push(xmlDiagnostic("warning", "EMPTY_DYNAMIC", `Dynamic <${dynamic.name}> is empty`, dynamic));
          continue;
        }
        const value = dynamic.name === "other-dynamics" ? dynamic.text.trim() : dynamic.name;
        if (value.length === 0) {
          diagnostics.push(xmlDiagnostic("warning", "EMPTY_DYNAMIC", "MusicXML other-dynamics must contain text", dynamic));
          continue;
        }
        marks.push({ id: `${idPrefix}-dynamic-${marks.length + 1}`, kind: "dynamic", value, ...normalizedPlacement === void 0 ? {} : { placement: normalizedPlacement } });
      }
    }
    for (const wordsNode of children(directionType, "words")) {
      if (Object.keys(wordsNode.attributes).length > 0)
        diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_WORDS_ATTRIBUTE", "MusicXML words formatting attributes are not represented by the semantic text direction model", wordsNode));
      const words = wordsNode.text.trim();
      if (words.length > 0)
        marks.push({ id: `${idPrefix}-text-${marks.length + 1}`, kind: "text", value: words, ...normalizedPlacement === void 0 ? {} : { placement: normalizedPlacement } });
    }
  }
  return marks;
}
function parseArticulations(node, diagnostics) {
  const containers = children(node, "notations").flatMap((notations) => children(notations, "articulations"));
  const values = containers.flatMap((container) => container.children.map((child2) => child2.name === "other-articulation" ? child2.text.trim() : child2.name).filter((value) => value.length > 0));
  const placements = [];
  for (const container of containers) {
    const unsupportedAttributes = Object.keys(container.attributes).filter((name) => name !== "placement");
    if (unsupportedAttributes.length > 0)
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_ARTICULATION_ATTRIBUTE", "Articulation attributes other than placement are not represented by the semantic model", container));
    const placement2 = attr(container, "placement");
    if (placement2 === void 0)
      continue;
    if (placement2 !== "above" && placement2 !== "below") {
      diagnostics.push(xmlDiagnostic("warning", "INVALID_ARTICULATION_PLACEMENT", "Articulation placement must be above or below; default placement used", container));
      continue;
    }
    placements.push(placement2);
  }
  const distinctPlacements = [...new Set(placements)];
  if (distinctPlacements.length > 1) {
    const source = containers.find((container) => attr(container, "placement") === placements[0]) ?? node;
    diagnostics.push(xmlDiagnostic("warning", "CONFLICTING_ARTICULATION_PLACEMENT", "Conflicting articulation placements were found; the first valid placement was used", source));
  }
  const placement = placements[0];
  return { values, ...placement === void 0 ? {} : { placement } };
}
function parseStringTechniques(node, diagnostics) {
  const result2 = [];
  for (const technical of children(node, "notations").flatMap((notations) => children(notations, "technical"))) {
    if (Object.keys(technical.attributes).length > 0)
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_STRING_TECHNIQUE_ATTRIBUTE", "String technical attributes are not represented by the bounded convention model", technical));
    for (const child2 of technical.children) {
      if ((child2.name === "up-bow" || child2.name === "down-bow" || child2.name === "snap-pizzicato" || child2.name === "open-string" || child2.name === "harmonic") && Object.keys(child2.attributes).length > 0) {
        diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_STRING_TECHNIQUE_ATTRIBUTE", "String technique element attributes are not represented by the bounded convention model", child2));
      }
      if (child2.name === "up-bow" || child2.name === "down-bow")
        result2.push(child2.name);
      else if (child2.name === "snap-pizzicato")
        result2.push("snap-pizzicato");
      else if (child2.name === "open-string")
        result2.push("open-string");
      else if (child2.name === "harmonic") {
        const natural = firstChild(child2, "natural");
        if (natural === void 0 || child2.children.some((item) => item.name !== "natural")) {
          diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_STRING_HARMONIC_TYPE", "Only natural string harmonics are represented; artificial or untyped harmonics were not retained", child2));
        } else
          result2.push("natural-harmonic");
      }
    }
  }
  return [...new Set(result2)];
}
function typeDurationValue(value) {
  const durations = {
    breve: { numerator: 2, denominator: 1 },
    whole: { numerator: 1, denominator: 1 },
    half: { numerator: 1, denominator: 2 },
    quarter: { numerator: 1, denominator: 4 },
    eighth: { numerator: 1, denominator: 8 },
    "16th": { numerator: 1, denominator: 16 },
    "32nd": { numerator: 1, denominator: 32 },
    "64th": { numerator: 1, denominator: 64 },
    "128th": { numerator: 1, denominator: 128 }
  };
  return value === void 0 ? void 0 : durations[value];
}
function parsePitch(node, diagnostics) {
  warnUnsupportedChildren(node, ["step", "alter", "octave"], diagnostics, "UNSUPPORTED_PITCH_ELEMENT");
  const step = childText(node, "step");
  const octaveText = childText(node, "octave");
  if (step !== "A" && step !== "B" && step !== "C" && step !== "D" && step !== "E" && step !== "F" && step !== "G") {
    diagnostics.push(xmlDiagnostic("error", "INVALID_PITCH_STEP", "Pitch step must be A through G", node));
    return null;
  }
  const octave = parseInteger(octaveText ?? "", "INVALID_PITCH_OCTAVE", "Pitch octave must be an integer", node, diagnostics);
  const alterText = childText(node, "alter");
  const alter = alterText === void 0 ? 0 : Number(alterText);
  if (octave === void 0 || !Number.isFinite(alter)) {
    diagnostics.push(xmlDiagnostic("error", "INVALID_PITCH", "Pitch octave and alter must be finite numbers", node));
    return null;
  }
  return { step, alter, octave };
}
function parseTuplet(node, diagnostics) {
  const tuplets = children(node, "notations").flatMap((notations) => children(notations, "tuplet"));
  if (tuplets.length === 0)
    return void 0;
  if (tuplets.length > 1)
    diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_NESTED_TUPLETS", "Nested tuplet ratios are not represented; the first tuplet ratio is used", tuplets[1]));
  const tupletNode = tuplets[0];
  if (tupletNode === void 0)
    return void 0;
  const actualNode = firstChild(tupletNode, "tuplet-actual");
  const normalNode = firstChild(tupletNode, "tuplet-normal");
  const actualText = childText(actualNode, "tuplet-number") ?? attr(actualNode, "number");
  const normalText = childText(normalNode, "tuplet-number") ?? attr(normalNode, "number");
  const actual = actualText === void 0 ? void 0 : Number(actualText);
  const normal = normalText === void 0 ? void 0 : Number(normalText);
  if (actual === void 0 || normal === void 0 || !Number.isInteger(actual) || actual <= 0 || !Number.isInteger(normal) || normal <= 0) {
    diagnostics.push(xmlDiagnostic("warning", "INVALID_TUPLET_RATIO", "Tuplet actual and normal numbers must be positive integers; tuplet timing ignored", tupletNode));
    return void 0;
  }
  return { actual, normal };
}
function mergeChord(previous, next) {
  if (previous.duration.numerator !== next.duration.numerator || previous.duration.denominator !== next.duration.denominator || next.kind !== "note" || !sameTuplet(previous.tuplet, next.tuplet))
    return null;
  const pitch = next.pitch;
  const flags = (event) => ({ ...event.tieStart ? { tieStart: true } : {}, ...event.tieStop ? { tieStop: true } : {} });
  const hasAnyTie = (ties) => ties.some((tie) => tie.tieStart === true || tie.tieStop === true);
  if (previous.kind === "chord") {
    const pitchTies = [...previous.pitchTies ?? previous.pitches.map(() => ({})), flags(next)];
    const positions = [...previous.tablaturePositions ?? previous.pitches.map(() => void 0), next.tablature];
    return { ...previous, pitches: [...previous.pitches, pitch], ...hasAnyTie(pitchTies) ? { pitchTies } : {}, ...positions.some((position) => position !== void 0) ? { tablaturePositions: positions.map((position) => position ?? { string: 1, fret: 0 }) } : {} };
  }
  if (previous.kind === "note") {
    const pitchTies = [flags(previous), flags(next)];
    return {
      kind: "chord",
      id: previous.id,
      duration: previous.duration,
      ...previous.onset === void 0 ? {} : { onset: previous.onset },
      ...previous.onsetPosition === void 0 ? {} : { onsetPosition: previous.onsetPosition },
      pitches: [previous.pitch, pitch],
      ...previous.beamMarkers === void 0 ? {} : { beamMarkers: previous.beamMarkers },
      ...previous.crossStaffFrom === void 0 ? {} : { crossStaffFrom: previous.crossStaffFrom },
      ...hasAnyTie(pitchTies) ? { pitchTies } : {},
      ...previous.tuplet === void 0 ? {} : { tuplet: previous.tuplet },
      ...previous.articulations === void 0 ? {} : { articulations: previous.articulations },
      ...previous.articulationPlacement === void 0 ? {} : { articulationPlacement: previous.articulationPlacement },
      ...previous.stringTechniques === void 0 ? {} : { stringTechniques: previous.stringTechniques },
      ...previous.lyrics === void 0 ? {} : { lyrics: previous.lyrics },
      ...previous.lyricSyllables === void 0 ? {} : { lyricSyllables: previous.lyricSyllables },
      ...previous.text === void 0 ? {} : { text: previous.text },
      ...previous.tablature === void 0 && next.tablature === void 0 ? {} : { tablaturePositions: [previous.tablature ?? { string: 1, fret: 0 }, next.tablature ?? { string: 1, fret: 0 }] }
    };
  }
  return null;
}
function sameTuplet(left, right) {
  return left?.actual === right?.actual && left?.normal === right?.normal;
}
function chordToneMetadataDiffers(previous, next) {
  if (next.stringTechniques !== void 0 && next.stringTechniques.length > 0) {
    const prior = "stringTechniques" in previous ? previous.stringTechniques ?? [] : [];
    if (JSON.stringify(prior) !== JSON.stringify(next.stringTechniques))
      return true;
  }
  if (next.articulations !== void 0 && next.articulations.length > 0) {
    const prior = "articulations" in previous ? previous.articulations ?? [] : [];
    if (JSON.stringify(prior) !== JSON.stringify(next.articulations))
      return true;
  }
  if (next.articulationPlacement !== void 0 && (!("articulationPlacement" in previous) || previous.articulationPlacement !== next.articulationPlacement))
    return true;
  if (next.lyrics !== void 0 && next.lyrics.length > 0) {
    const prior = "lyrics" in previous ? previous.lyrics ?? [] : [];
    if (JSON.stringify(prior) !== JSON.stringify(next.lyrics))
      return true;
  }
  if (next.lyricSyllables !== void 0 && next.lyricSyllables.length > 0) {
    const prior = "lyricSyllables" in previous ? previous.lyricSyllables ?? [] : [];
    if (JSON.stringify(prior) !== JSON.stringify(next.lyricSyllables))
      return true;
  }
  return next.text !== void 0 && next.text.length > 0 && (!("text" in previous) || previous.text !== next.text);
}
function parseTempo(node, diagnostics) {
  const sound = firstChild(node, "sound");
  const metronome = children(node, "direction-type").map((directionType) => firstChild(directionType, "metronome")).find((item) => item !== void 0);
  if (metronome !== void 0) {
    warnUnsupportedChildren(metronome, ["beat-unit", "per-minute"], diagnostics, "UNSUPPORTED_METRONOME_ELEMENT");
    if (Object.keys(metronome.attributes).length > 0)
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_METRONOME_ATTRIBUTE", "Metronome attributes are not represented by the semantic tempo model", metronome));
  }
  const value = attr(sound, "tempo") ?? childText(metronome, "per-minute");
  if (value === void 0)
    return void 0;
  const beatsPerMinute = Number(value);
  if (!Number.isFinite(beatsPerMinute) || beatsPerMinute <= 0) {
    diagnostics.push(xmlDiagnostic("error", "INVALID_TEMPO", "Tempo must be finite and positive", node));
    return void 0;
  }
  const beatUnitText = childText(metronome, "beat-unit");
  const supportedBeatUnits = /* @__PURE__ */ new Set(["whole", "half", "quarter", "eighth", "16th", "32nd"]);
  if (beatUnitText !== void 0 && !supportedBeatUnits.has(beatUnitText))
    diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_TEMPO_BEAT_UNIT", `Tempo beat unit ${beatUnitText} is unsupported; quarter note assumed`, metronome ?? node));
  const beatUnit = metronome === void 0 ? 4 : beatUnitValue(beatUnitText);
  return { beatsPerMinute, beatUnit };
}
function beatUnitValue(value) {
  if (value === "whole")
    return 1;
  if (value === "half")
    return 2;
  if (value === "quarter" || value === void 0)
    return 4;
  if (value === "eighth")
    return 8;
  if (value === "16th")
    return 16;
  return 4;
}
function mapClef(sign, line, node, diagnostics) {
  if (sign !== "G" && sign !== "F" && sign !== "C" && sign !== "percussion" && sign !== "TAB") {
    diagnostics.push(xmlDiagnostic("error", "INVALID_CLEF", "Clef sign must be G, F, C, percussion, or TAB", node));
    return void 0;
  }
  const parsedLine = line === void 0 ? void 0 : Number(line);
  if (parsedLine !== void 0 && (!Number.isInteger(parsedLine) || parsedLine <= 0)) {
    diagnostics.push(xmlDiagnostic("error", "INVALID_CLEF", "Clef line must be a positive integer", node));
    return void 0;
  }
  const octaveText = childText(node, "clef-octave-change");
  const octaveChange = octaveText === void 0 ? void 0 : Number(octaveText);
  if (octaveChange !== void 0 && !Number.isInteger(octaveChange)) {
    diagnostics.push(xmlDiagnostic("error", "INVALID_CLEF", "Clef octave-change must be an integer", node));
    return void 0;
  }
  return { sign, ...parsedLine === void 0 ? {} : { line: parsedLine }, ...octaveChange === void 0 ? {} : { octaveChange } };
}
function parseMeasureNumber(node, fallback, diagnostics) {
  const value = attr(node, "number");
  if (value === void 0)
    return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    diagnostics.push(xmlDiagnostic("warning", "INVALID_MEASURE_NUMBER", "Measure number is invalid; sequential number used", node));
    return fallback;
  }
  return parsed;
}
function parsePositiveInteger(value, code, message, node, diagnostics) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    diagnostics.push(xmlDiagnostic("error", code, message, node));
    return void 0;
  }
  return parsed;
}
function parseInteger(value, code, message, node, diagnostics) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) {
    diagnostics.push(xmlDiagnostic("error", code, message, node));
    return void 0;
  }
  return parsed;
}
function createBoundedDiagnostics(limit) {
  const diagnostics = [];
  let truncated = false;
  Object.defineProperty(diagnostics, "push", {
    value: (...items) => {
      for (const item of items) {
        if (diagnostics.length < limit - 1) {
          Array.prototype.push.call(diagnostics, item);
        } else if (!truncated) {
          Array.prototype.push.call(diagnostics, { severity: "warning", code: "MUSICXML_DIAGNOSTICS_TRUNCATED", message: "Additional MusicXML diagnostics were omitted after reaching the configured limit" });
          truncated = true;
          break;
        } else {
          break;
        }
      }
      return diagnostics.length;
    }
  });
  return diagnostics;
}
function resolveParseLimits(options, diagnostics) {
  const limits = { ...DEFAULT_PARSE_LIMITS };
  for (const key of ["maxInputBytes", "maxXmlDepth", "maxXmlNodes", "maxDiagnostics"]) {
    const value = options[key];
    if (value === void 0)
      continue;
    if (!Number.isSafeInteger(value) || value < 1 || value > HARD_PARSE_LIMITS[key] || key === "maxDiagnostics" && value < 2) {
      diagnostics.push({ severity: "error", code: "INVALID_MUSICXML_PARSE_LIMIT", message: `${key} must be a positive integer within the supported hard limit${key === "maxDiagnostics" ? " and at least 2" : ""}` });
      return null;
    }
    limits[key] = value;
  }
  return limits;
}
function utf8ByteLengthExceeds(source, limit) {
  let bytes = 0;
  for (let index = 0; index < source.length; index += 1) {
    const code = source.charCodeAt(index);
    if (code <= 127)
      bytes += 1;
    else if (code <= 2047)
      bytes += 2;
    else if (code >= 55296 && code <= 56319 && index + 1 < source.length) {
      const next = source.charCodeAt(index + 1);
      if (next >= 56320 && next <= 57343) {
        bytes += 4;
        index += 1;
      } else
        bytes += 3;
    } else
      bytes += 3;
    if (bytes > limit)
      return true;
  }
  return false;
}
function parseXml(source, diagnostics, limits) {
  const roots = [];
  const stack = [];
  const tokenPattern = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<![^>]*>|<\/?[^>]+>|[^<]+/g;
  let nodeCount = 0;
  for (const match of source.matchAll(tokenPattern)) {
    const token = match[0];
    const offset = match.index ?? 0;
    if (token.startsWith("<!--") || token.startsWith("<?") || token.startsWith("<!"))
      continue;
    if (!token.startsWith("<")) {
      const parent = stack[stack.length - 1];
      if (parent !== void 0)
        parent.text += token;
      continue;
    }
    if (token.startsWith("</")) {
      const name2 = token.slice(2, -1).trim();
      const current2 = stack.pop();
      if (current2 === void 0 || current2.name !== name2) {
        diagnostics.push(xmlDiagnosticAt("error", "MALFORMED_XML", `Unexpected closing tag </${name2}>`, source, offset));
        return null;
      }
      const node = { name: current2.name, attributes: current2.attributes, children: current2.children, text: current2.text, offset: current2.offset, source };
      const parent = stack[stack.length - 1];
      if (parent !== void 0)
        parent.children.push(node);
      else
        roots.push(node);
      continue;
    }
    const selfClosing = token.endsWith("/>");
    const inside = token.slice(1, selfClosing ? -2 : -1).trim();
    const nameMatch = /^([^\s/>]+)/.exec(inside);
    if (nameMatch === null) {
      diagnostics.push(xmlDiagnosticAt("error", "MALFORMED_XML", "Malformed XML start tag", source, offset));
      return null;
    }
    const name = nameMatch[1];
    if (name === void 0) {
      diagnostics.push(xmlDiagnosticAt("error", "MALFORMED_XML", "Malformed XML element name", source, offset));
      return null;
    }
    nodeCount += 1;
    if (nodeCount > limits.maxXmlNodes) {
      diagnostics.push(xmlDiagnosticAt("error", "MUSICXML_NODE_LIMIT_EXCEEDED", `MusicXML exceeds the ${limits.maxXmlNodes}-element limit`, source, offset));
      return null;
    }
    if (stack.length + 1 > limits.maxXmlDepth) {
      diagnostics.push(xmlDiagnosticAt("error", "MUSICXML_DEPTH_LIMIT_EXCEEDED", `MusicXML exceeds the ${limits.maxXmlDepth}-level XML depth limit`, source, offset));
      return null;
    }
    const attributes = {};
    const attrText = inside.slice(name.length);
    const attrPattern = /([^\s=]+)\s*=\s*(["'])(.*?)\2/g;
    for (const attrMatch of attrText.matchAll(attrPattern)) {
      const key = attrMatch[1];
      const value = attrMatch[3];
      if (key !== void 0 && value !== void 0)
        attributes[key] = decodeXml(value);
    }
    const current = { name, attributes, children: [], text: "", offset };
    if (selfClosing) {
      const node = { name, attributes, children: [], text: "", offset, source };
      const parent = stack[stack.length - 1];
      if (parent !== void 0)
        parent.children.push(node);
      else
        roots.push(node);
    } else
      stack.push(current);
  }
  if (stack.length > 0 || roots.length !== 1) {
    diagnostics.push(xmlDiagnosticAt("error", "MALFORMED_XML", "MusicXML must contain one well-formed root element", source, source.length));
    return null;
  }
  return roots[0] ?? null;
}
function warnUnsupportedChildren(node, supported, diagnostics, code) {
  for (const child2 of node.children) {
    if (!supported.includes(child2.name))
      diagnostics.push(xmlDiagnostic("warning", code, `Unsupported <${child2.name}> was ignored`, child2));
  }
}
function children(node, name) {
  return node === void 0 ? [] : node.children.filter((child2) => child2.name === name);
}
function firstChild(node, name) {
  return children(node, name)[0];
}
function childText(node, name) {
  const child2 = firstChild(node, name);
  return child2?.text.trim();
}
function hasChild(node, name) {
  return firstChild(node, name) !== void 0;
}
function attr(node, name) {
  return node?.attributes[name];
}
function partName(id) {
  return id.startsWith("P") ? id : `Part ${id}`;
}
function instrumentConventionForName(name) {
  const normalized = name.trim().toLowerCase();
  if (normalized.includes("orchestra") || normalized.includes("string ensemble"))
    return "orchestral-strings";
  if (normalized.includes("violin"))
    return "violin";
  if (normalized.includes("viola"))
    return "viola";
  if (normalized.includes("cello") || normalized.includes("violoncello"))
    return "cello";
  if (normalized.includes("double bass") || normalized.includes("contrabass"))
    return "double-bass";
  return void 0;
}
function instrumentFamilyForName(name) {
  const normalized = name.trim().toLowerCase();
  if (normalized.includes("bass drum") || normalized.includes("percussion") || normalized.includes("drum kit"))
    return "percussion";
  if (normalized.includes("guitar") || normalized.includes("banjo") || normalized.includes("mandolin") || normalized.includes("ukulele") || normalized === "bass" || normalized.includes("bass guitar") || normalized.includes("electric bass"))
    return "plucked";
  if (normalized.includes("violin") || normalized.includes("viola") || normalized.includes("cello") || normalized.includes("double bass") || normalized.includes("contrabass") || normalized.includes("orchestra") || normalized.includes("string ensemble"))
    return "strings";
  return "other";
}
function decodeXml(value) {
  return value.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
}
function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}
function xmlDiagnostic(severity, code, message, node) {
  return { severity, code, message, ...locationForOffset(node.source, node.offset) };
}
function xmlDiagnosticAt(severity, code, message, source, offset) {
  return { severity, code, message, ...locationForOffset(source, offset) };
}
function locationForOffset(source, offset) {
  if (source.length === 0)
    return {};
  const prefix = source.slice(0, offset);
  return { line: prefix.split("\n").length, column: offset - prefix.lastIndexOf("\n") };
}

// dist/import/musescore.js
var DEFAULT_METER = { beats: 4, beatUnit: 4 };
var DEFAULT_CLEF = { sign: "G", line: 2 };
var DEFAULT_KEY = { fifths: 0, mode: "major" };
function parseMuseScore(source, options = {}) {
  const parsed = parseSafeXml(source, options);
  const diagnostics = [...parsed.diagnostics];
  const root = parsed.root;
  if (root === null)
    return { document: null, diagnostics };
  if (root.name !== "museScore") {
    diagnostics.push({ severity: "error", code: "UNSUPPORTED_MSCX_ROOT", message: "Only museScore XML is supported by the bounded MSCX adapter", ...location(root) });
    return { document: null, diagnostics };
  }
  const score = child(root, "Score");
  if (score === void 0) {
    diagnostics.push({ severity: "error", code: "MISSING_MSCX_SCORE", message: "MuseScore XML must contain a Score element", ...location(root) });
    return { document: null, diagnostics };
  }
  const parts = children2(score, "Part");
  if (parts.length === 0) {
    diagnostics.push({ severity: "error", code: "MISSING_MSCX_PART", message: "MuseScore XML must contain at least one Part", ...location(score) });
    return { document: null, diagnostics };
  }
  const document = {
    schemaVersion: 1,
    id: "musescore-score",
    title: metaTitle(score) ?? "Untitled score",
    parts: parts.map((part, partIndex) => parsePart2(part, partIndex, diagnostics))
  };
  diagnostics.push(...validateScore(document));
  if (diagnostics.some(({ severity }) => severity === "error"))
    return { document: null, diagnostics };
  return { document, diagnostics };
}
function parsePart2(node, partIndex, diagnostics) {
  const partId = `part-${partIndex + 1}`;
  const name = childText2(node, "trackName") ?? childText2(child(node, "Instrument"), "longName") ?? `Part ${partIndex + 1}`;
  const staffNodes = children2(node, "Staff");
  const effectiveStaffNodes = staffNodes.length === 0 ? [node] : staffNodes;
  const staves = effectiveStaffNodes.map((staffNode, staffIndex) => parseStaff(staffNode, partIndex, staffIndex, diagnostics));
  return { id: partId, name, staves };
}
function parseStaff(node, partIndex, staffIndex, diagnostics) {
  const measures = children2(node, "Measure");
  if (measures.length === 0)
    diagnostics.push({ severity: "error", code: "MISSING_MSCX_MEASURE", message: `MSCX staff ${staffIndex + 1} has no measures`, ...location(node) });
  return {
    id: `part-${partIndex + 1}-staff-${staffIndex + 1}`,
    name: `Staff ${staffIndex + 1}`,
    measures: measures.map((measure, measureIndex) => parseMeasure2(measure, partIndex, staffIndex, measureIndex, diagnostics))
  };
}
function parseMeasure2(node, partIndex, staffIndex, measureIndex, diagnostics) {
  const meterNode = child(node, "TimeSig");
  const meter = meterNode === void 0 ? DEFAULT_METER : positiveMeter(numberText(meterNode, "sigN"), numberText(meterNode, "sigD"), meterNode, diagnostics);
  const clef = parseClef(child(node, "Clef"), diagnostics);
  const keySignature = parseKey(child(node, "KeySig"), diagnostics);
  const voiceNodes = children2(node, "voice");
  const effectiveVoices = voiceNodes.length === 0 ? [node] : voiceNodes;
  return {
    id: `part-${partIndex + 1}-staff-${staffIndex + 1}-measure-${measureIndex + 1}`,
    number: numberText(node, "no") ?? measureIndex + 1,
    meter,
    clef,
    keySignature,
    voices: effectiveVoices.map((voice, voiceIndex) => parseVoice(voice, measureIndex, voiceIndex, diagnostics))
  };
}
function parseVoice(node, measureIndex, voiceIndex, diagnostics) {
  const eventNodes = node.children.flatMap((candidate) => {
    if (candidate.name === "Chord" || candidate.name === "Rest")
      return [{ node: candidate }];
    if (candidate.name !== "Tuplet")
      return [];
    const ratio = parseTuplet2(candidate, diagnostics);
    const members = candidate.children.filter((childNode) => childNode.name === "Chord" || childNode.name === "Rest");
    if (members.length === 0)
      diagnostics.push({ severity: "error", code: "EMPTY_MSCX_TUPLET", message: "MSCX Tuplet must contain at least one Chord or Rest", ...location(candidate) });
    return ratio === null ? [] : members.map((member) => ({ node: member, tuplet: ratio }));
  });
  let onset = timingPosition(0, 1);
  const events = [];
  for (let eventIndex = 0; eventIndex < eventNodes.length; eventIndex += 1) {
    const entry = eventNodes[eventIndex];
    if (entry === void 0)
      continue;
    const eventNode = entry.node;
    const eventDuration = parseDuration(eventNode, diagnostics);
    if (eventDuration === null)
      continue;
    const tuplet = entry.tuplet;
    const common = { duration: eventDuration, onsetPosition: onset, ...tuplet === void 0 ? {} : { tuplet } };
    if (eventNode.name === "Rest") {
      events.push({ kind: "rest", id: `measure-${measureIndex + 1}-voice-${voiceIndex + 1}-event-${eventIndex + 1}`, ...common });
    } else {
      const notes = children2(eventNode, "Note");
      const pitches = notes.map((note) => parsePitch2(childText2(note, "pitch"), note, diagnostics)).filter((pitch) => pitch !== null);
      if (pitches.length === 0)
        diagnostics.push({ severity: "error", code: "MISSING_MSCX_PITCH", message: "MSCX Chord has no supported pitched Note", ...location(eventNode) });
      else if (pitches.length === 1)
        events.push({ kind: "note", id: `measure-${measureIndex + 1}-voice-${voiceIndex + 1}-event-${eventIndex + 1}`, ...common, pitch: pitches[0] });
      else
        events.push({ kind: "chord", id: `measure-${measureIndex + 1}-voice-${voiceIndex + 1}-event-${eventIndex + 1}`, ...common, pitches });
    }
    const effective = effectiveTimingDuration(eventDuration, tuplet);
    onset = addTimingPositions(onset, effective);
  }
  return { id: `voice-${voiceIndex + 1}`, events };
}
function parseTuplet2(node, diagnostics) {
  const ratioText = childText2(node, "ratio");
  const ratioParts = ratioText?.split("/").map((value) => Number(value.trim()));
  const actual = numberText(node, "actualNotes") ?? ratioParts?.[0];
  const normal = numberText(node, "normalNotes") ?? ratioParts?.[1];
  if (actual === void 0 || normal === void 0 || actual <= 0 || normal <= 0) {
    diagnostics.push({ severity: "error", code: "INVALID_MSCX_TUPLET", message: "MSCX Tuplet requires positive actualNotes and normalNotes values", ...location(node) });
    return null;
  }
  return { actual, normal };
}
function parseDuration(node, diagnostics) {
  const type = childText2(node, "durationType");
  const values = { longa: [4, 1], breve: [2, 1], whole: [1, 1], half: [1, 2], quarter: [1, 4], eighth: [1, 8], "16th": [1, 16], "32nd": [1, 32], "64th": [1, 64], "128th": [1, 128], "256th": [1, 256] };
  const base = type === void 0 ? void 0 : values[type];
  if (base === void 0) {
    diagnostics.push({ severity: "error", code: "UNSUPPORTED_MSCX_DURATION", message: `MSCX duration type ${type ?? "missing"} is outside the bounded adapter`, ...location(node) });
    return null;
  }
  const dotNode = child(node, "dots");
  const dots = dotNode === void 0 ? 0 : Math.max(0, Math.min(3, Number(dotNode.text.trim()) || children2(dotNode, "dot").length || 1));
  let numerator = base[0];
  let denominator = base[1];
  for (let index = 0; index < dots; index += 1) {
    numerator = numerator * 2 + base[0];
    denominator *= 2;
  }
  return duration(numerator, denominator);
}
function parsePitch2(value, node, diagnostics) {
  const midi = value === void 0 ? NaN : Number(value);
  if (!Number.isInteger(midi) || midi < 0 || midi > 127) {
    diagnostics.push({ severity: "error", code: "INVALID_MSCX_PITCH", message: `MSCX pitch ${value ?? "missing"} is not a MIDI pitch from 0 through 127`, ...location(node) });
    return null;
  }
  const names = [["C", 0], ["C", 1], ["D", 0], ["D", 1], ["E", 0], ["F", 0], ["F", 1], ["G", 0], ["G", 1], ["A", 0], ["A", 1], ["B", 0]];
  const [step, alter] = names[midi % 12];
  return { step, alter, octave: Math.floor(midi / 12) - 1 };
}
function parseClef(node, diagnostics) {
  const value = childText2(node, "concertClef") ?? childText2(node, "subtype") ?? "G";
  if (value === "G" || value === "F" || value === "C" || value === "TAB" || value === "percussion")
    return { sign: value, ...value === "G" ? { line: 2 } : value === "F" ? { line: 4 } : value === "C" ? { line: 3 } : {} };
  if (node !== void 0)
    diagnostics.push({ severity: "warning", code: "UNSUPPORTED_MSCX_CLEF", message: `MSCX clef ${value} falls back to treble`, ...location(node) });
  return DEFAULT_CLEF;
}
function parseKey(node, diagnostics) {
  if (node === void 0)
    return DEFAULT_KEY;
  const fifths = Number(childText2(node, "accidental"));
  if (Number.isInteger(fifths) && fifths >= -7 && fifths <= 7)
    return { fifths, mode: "major" };
  diagnostics.push({ severity: "warning", code: "UNSUPPORTED_MSCX_KEY", message: "MSCX key signature is outside the bounded -7..7 accidental range; C major is used", ...location(node) });
  return DEFAULT_KEY;
}
function positiveMeter(beats, beatUnit, node, diagnostics) {
  if (beats !== void 0 && beatUnit !== void 0 && beats > 0 && beatUnit > 0)
    return { beats, beatUnit };
  diagnostics.push({ severity: "warning", code: "INVALID_MSCX_METER", message: "MSCX time signature is invalid; 4/4 is used", ...location(node) });
  return DEFAULT_METER;
}
function metaTitle(score) {
  return children2(score, "metaTag").find((node) => node.attributes.name === "workTitle")?.text.trim() || children2(score, "metaTag").find((node) => node.attributes.name === "movementTitle")?.text.trim();
}
function child(node, name) {
  return node?.children.find((candidate) => candidate.name === name);
}
function children2(node, name) {
  return node?.children.filter((candidate) => candidate.name === name) ?? [];
}
function childText2(node, name) {
  return child(node, name)?.text.trim() || void 0;
}
function numberText(node, name) {
  const value = childText2(node, name);
  const number = value === void 0 ? NaN : Number(value);
  return Number.isInteger(number) ? number : void 0;
}
function location(node) {
  const prefix = node.source.slice(0, node.offset);
  const line = prefix.split("\n").length;
  const lastBreak = prefix.lastIndexOf("\n");
  return { line, column: node.offset - lastBreak };
}

// dist/export/musicxml.js
function exportMusicXml(document) {
  const diagnostics = [];
  for (const part of document.parts) {
    const declaredInstrumentIds = new Set((part.instrumentDeclarations ?? []).map(({ id }) => id));
    if (part.instrument !== void 0 && part.instrument.family !== "other")
      diagnostics.push({ severity: "warning", code: "EXPORT_INSTRUMENT_FAMILY_NOT_PRESERVED", message: `Part ${part.id} instrument family '${part.instrument.family}' has no equivalent in the current MusicXML export subset` });
    if (part.instrument?.range !== void 0)
      diagnostics.push({ severity: "warning", code: "EXPORT_INSTRUMENT_RANGE_NOT_PRESERVED", message: `Part ${part.id} instrument written range is engine policy metadata and is not representable in the current MusicXML export subset` });
    if (part.instrument?.convention !== void 0)
      diagnostics.push({ severity: "warning", code: "EXPORT_INSTRUMENT_CONVENTION_NOT_PRESERVED", message: `Part ${part.id} instrument convention '${part.instrument.convention}' is engine policy metadata and is not directly representable in the current MusicXML export subset` });
    part.staves.forEach((staff, staffIndex) => {
      if (staff.name !== `${part.id} staff ${staffIndex + 1}`)
        diagnostics.push({ severity: "warning", code: "EXPORT_STAFF_NAME_NOT_PRESERVED", message: `Staff ${staff.id} name cannot be represented by the current MusicXML export subset` });
      const warnedLabels = /* @__PURE__ */ new Set();
      for (const measure of staff.measures)
        for (const voice of measure.voices) {
          for (const event of voice.events) {
            if (event.kind !== "unpitched")
              continue;
            if (event.instrumentId === void 0)
              diagnostics.push({ severity: "warning", code: "EXPORT_MISSING_PERCUSSION_INSTRUMENT_REFERENCE", message: `Unpitched event ${event.id} has no instrument id reference` });
            else if (!declaredInstrumentIds.has(event.instrumentId))
              diagnostics.push({ severity: "warning", code: "EXPORT_UNDECLARED_PERCUSSION_INSTRUMENT_ID", message: `Unpitched event ${event.id} references undeclared score-instrument id ${event.instrumentId}` });
          }
          if (voice.label !== void 0 && voice.label.length > 0 && !warnedLabels.has(voice.label)) {
            diagnostics.push({ severity: "warning", code: "EXPORT_VOICE_LABEL_NOT_PRESERVED", message: `Voice ${voice.id} label cannot be represented independently from its MusicXML voice identifier` });
            warnedLabels.add(voice.label);
          }
        }
    });
  }
  const parts = document.parts.map((part) => {
    const partXml = part.staves[0]?.measures.map((measure, measureIndex) => {
      const staffMeasures = part.staves.map((staff) => staff.measures[measureIndex]);
      if (staffMeasures.some((item) => item === void 0)) {
        diagnostics.push({ severity: "warning", code: "EXPORT_STAFF_MEASURE_MISMATCH", message: `Part ${part.id} has staves with different measure counts` });
      }
      const available = staffMeasures.filter((item) => item !== void 0);
      const divisions = chooseDivisions(available, diagnostics);
      const attributes = attributesXml(available, divisions, part.instrument?.transposition, part.staves);
      let priorCursor = 0;
      let hasPriorVoice = false;
      const body = available.map((staffMeasure, staffIndex) => {
        const staffNumber = staffIndex + 1;
        const voices = staffMeasure.voices;
        let xml = staffIndex === 0 ? attributes : "";
        xml += harmonyXml(staffMeasure.chordSymbols ?? [], staffNumber, divisions, diagnostics);
        for (let voiceIndex = 0; voiceIndex < voices.length; voiceIndex += 1) {
          const voice = voices[voiceIndex];
          if (voice === void 0)
            continue;
          if (hasPriorVoice && priorCursor > 0)
            xml += `<backup><duration>${priorCursor}</duration></backup>`;
          if (voiceIndex === 0)
            xml += directionXml(staffMeasure.directions ?? [], staffMeasure.navigationControls ?? [], exportHairpinsForMeasure(staffMeasure, part.staves[staffIndex]?.measures ?? []), staffMeasure.tempo, staffNumber, divisions, diagnostics);
          const rendered = voiceXml(voice, divisions, staffNumber, voiceIndex + 1, diagnostics);
          xml += rendered.xml;
          priorCursor = rendered.cursor;
          hasPriorVoice = true;
        }
        return xml;
      }).join("");
      return `<measure number="${measure.number}">${body}${barlineXml(available[0]?.barlines ?? [])}</measure>`;
    }) ?? [];
    if (part.staves.some((staff) => staff.measures.length !== (part.staves[0]?.measures.length ?? 0)))
      diagnostics.push({ severity: "warning", code: "EXPORT_STAFF_MEASURE_MISMATCH", message: `Part ${part.id} has staves with different measure counts` });
    return `<part id="${escapeXml2(part.id)}">${partXml.join("")}</part>`;
  });
  const partList = document.parts.map((part) => {
    const instruments = (part.instrumentDeclarations ?? []).map(({ id, name }) => `<score-instrument id="${escapeXml2(id)}"><instrument-name>${escapeXml2(name)}</instrument-name></score-instrument>`).join("");
    const fallbackInstrument = instruments.length === 0 && part.instrument !== void 0 ? `<score-instrument id="${escapeXml2(`${part.id}-instrument`)}"><instrument-name>${escapeXml2(part.instrument.name)}</instrument-name></score-instrument>` : "";
    return `<score-part id="${escapeXml2(part.id)}"><part-name>${escapeXml2(part.name)}</part-name>${instruments}${fallbackInstrument}</score-part>`;
  }).join("");
  const source = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0"><work><work-title>${escapeXml2(document.title)}</work-title></work><part-list>${partList}</part-list>${parts.join("")}</score-partwise>`;
  return { source, diagnostics };
}
function attributesXml(measures, divisions, transposition, staves) {
  const staffCount = measures.length;
  const parts = measures.map((measure, index) => {
    const number = staffCount > 1 ? ` number="${index + 1}"` : "";
    const staff = staves[index];
    const details = staff?.notationKind === "tablature" ? `<staff-details${number}><staff-lines>${staff.tuning?.length ?? 6}</staff-lines>${(staff.tuning ?? []).map((pitch, tuningIndex) => `<staff-tuning line="${tuningIndex + 1}"><tuning-step>${pitch.step}</tuning-step>${pitch.alter === 0 ? "" : `<tuning-alter>${pitch.alter}</tuning-alter>`}<tuning-octave>${pitch.octave}</tuning-octave></staff-tuning>`).join("")}</staff-details>` : "";
    return `<key${number}><fifths>${measure.keySignature.fifths}</fifths><mode>${escapeXml2(measure.keySignature.mode)}</mode></key><time${number}><beats>${measure.meter.beats}</beats><beat-type>${measure.meter.beatUnit}</beat-type></time><clef${number}><sign>${escapeXml2(measure.clef.sign)}</sign>${measure.clef.line === void 0 ? "" : `<line>${measure.clef.line}</line>`}${measure.clef.octaveChange === void 0 ? "" : `<clef-octave-change>${measure.clef.octaveChange}</clef-octave-change>`}</clef>${details}`;
  }).join("");
  const transpose = transposition === void 0 ? "" : `<transpose><diatonic>${transposition.diatonicSteps}</diatonic><chromatic>${transposition.chromaticSemitones}</chromatic>${transposition.octaveChange === void 0 ? "" : `<octave-change>${transposition.octaveChange}</octave-change>`}</transpose>`;
  return `<attributes><divisions>${divisions}</divisions><staves>${staffCount}</staves>${parts}${transpose}</attributes>`;
}
function barlineXml(barlines) {
  return (barlines ?? []).map((barline) => {
    const repeat = barline.repeat === void 0 ? "" : `<repeat direction="${barline.repeat.direction}"${barline.repeat.times === void 0 ? "" : ` times="${barline.repeat.times}"`}/>`;
    const ending = barline.ending === void 0 ? "" : `<ending number="${escapeXml2(barline.ending.number)}" type="${barline.ending.type}"/>`;
    return `<barline location="${barline.location}">${ending}${repeat}</barline>`;
  }).join("");
}
function chooseDivisions(measures, diagnostics) {
  let divisions = 1;
  for (const measure of measures) {
    for (const symbol of measure.chordSymbols ?? [])
      divisions = lcm(divisions, symbol.onsetPosition.denominator);
    for (const hairpin of measure.hairpins ?? []) {
      divisions = lcm(divisions, hairpin.startPosition.denominator);
      divisions = lcm(divisions, hairpin.endPosition.denominator);
    }
    for (const voice of measure.voices)
      for (const event of voice.events) {
        divisions = lcm(divisions, event.duration.denominator);
        if (event.onsetPosition !== void 0)
          divisions = lcm(divisions, event.onsetPosition.denominator);
        if (event.tuplet !== void 0)
          divisions = lcm(divisions, event.duration.denominator * event.tuplet.actual);
        if (event.kind === "note" || event.kind === "chord")
          for (const grace of event.graceNotes ?? []) {
            if (grace.makeTime !== void 0)
              divisions = lcm(divisions, grace.makeTime.denominator);
          }
      }
  }
  if (divisions > 16384) {
    diagnostics.push({ severity: "warning", code: "EXPORT_DIVISIONS_LIMITED", message: "Exact durations require more than 16384 MusicXML divisions; exported positions may be rounded" });
  }
  return Math.max(1, Math.min(divisions, 16384));
}
function exportHairpinsForMeasure(measure, staffMeasures) {
  const entries2 = [];
  for (const hairpin of measure.hairpins ?? [])
    entries2.push({ hairpin, mode: hairpin.startMeasureId === void 0 ? "both" : "stop" });
  for (const candidate of staffMeasures.flatMap((item) => item.hairpins ?? [])) {
    if (candidate.startMeasureId === measure.id || measure.id.startsWith(`${candidate.startMeasureId}-staff-`))
      entries2.push({ hairpin: candidate, mode: "start" });
  }
  return entries2;
}
function harmonyXml(symbols, staff, divisions, diagnostics) {
  return symbols.filter((symbol) => symbol.staffNumber === staff).map((symbol) => {
    const ticksExact = symbol.onsetPosition.numerator * divisions * 4 / symbol.onsetPosition.denominator;
    const ticks = Math.round(ticksExact);
    if (Math.abs(ticks - ticksExact) > 1e-12)
      diagnostics.push({ severity: "warning", code: "EXPORT_CHORD_SYMBOL_OFFSET_ROUNDED", message: `Chord symbol ${symbol.id} onset was rounded to MusicXML divisions` });
    const root = `<root><root-step>${symbol.root.step}</root-step>${symbol.root.alter === 0 ? "" : `<root-alter>${symbol.root.alter}</root-alter>`}</root>`;
    const bass = symbol.bass === void 0 ? "" : `<bass><bass-step>${symbol.bass.step}</bass-step>${symbol.bass.alter === 0 ? "" : `<bass-alter>${symbol.bass.alter}</bass-alter>`}</bass>`;
    const degrees = (symbol.alterations ?? []).map((item) => `<degree><degree-value>${item.degree}</degree-value><degree-alter>${item.alter}</degree-alter><degree-type>${item.type ?? "alter"}</degree-type></degree>`).join("");
    const offset = ticks === 0 ? "" : `<offset>${ticks}</offset>`;
    return `<harmony>${root}<kind>${escapeXml2(symbol.quality)}</kind>${bass}${degrees}${offset}<staff>${staff}</staff></harmony>`;
  }).join("");
}
function voiceXml(voice, divisions, staff, fallbackVoiceNumber, diagnostics) {
  let xml = "";
  let cursor = 0;
  const voiceIdentifier = canonicalVoiceIdentifier(voice, fallbackVoiceNumber, diagnostics);
  for (const event of voice.events) {
    const onset = event.onsetPosition === void 0 ? event.onset === void 0 ? cursor / (divisions * 4) : event.onset : event.onsetPosition.numerator / event.onsetPosition.denominator;
    const targetTicks = Math.round(onset * divisions * 4);
    if (Math.abs(targetTicks / (divisions * 4) - onset) > 1e-12)
      diagnostics.push({ severity: "warning", code: "EXPORT_ONSET_ROUNDED", message: `Event ${event.id} onset was rounded to the selected MusicXML divisions` });
    if (targetTicks > cursor)
      xml += `<forward><duration>${targetTicks - cursor}</duration><voice>${escapeXml2(voiceIdentifier)}</voice><staff>${staff}</staff></forward>`;
    else if (targetTicks < cursor)
      xml += `<backup><duration>${cursor - targetTicks}</duration></backup>`;
    const exactTicks = event.duration.numerator * divisions * 4 / event.duration.denominator;
    const ticks = Math.round(exactTicks);
    if (Math.abs(ticks - exactTicks) > 1e-12)
      diagnostics.push({ severity: "warning", code: "EXPORT_DURATION_ROUNDED", message: `Event ${event.id} duration was rounded to the selected MusicXML divisions` });
    if (ticks <= 0) {
      diagnostics.push({ severity: "warning", code: "EXPORT_UNREPRESENTABLE_DURATION", message: `Event ${event.id} duration is below the selected MusicXML division` });
      continue;
    }
    if (event.kind === "note" || event.kind === "chord")
      for (const grace of event.graceNotes ?? [])
        xml += graceNoteXml(grace, voiceIdentifier, staff, divisions, diagnostics);
    if (event.kind === "rest")
      xml += noteXml(event, null, ticks, voiceIdentifier, staff, false);
    else if (event.kind === "note")
      xml += noteXml(event, event.pitch, ticks, voiceIdentifier, staff, false);
    else if (event.kind === "unpitched")
      xml += noteXml(event, null, ticks, voiceIdentifier, staff, false);
    else if (event.pitches.length === 1) {
      diagnostics.push({ severity: "warning", code: "EXPORT_SINGLE_TONE_CHORD_DOWNGRADED", message: `Chord ${event.id} contains one tone and will be exported as a note` });
      xml += noteXml(event, event.pitches[0] ?? null, ticks, voiceIdentifier, staff, false, event.pitchTies?.[0]);
    } else
      event.pitches.forEach((pitch, index) => {
        xml += noteXml(event, pitch, ticks, voiceIdentifier, staff, index > 0, event.pitchTies?.[index]);
      });
    const effective = effectiveTimingDuration(event.duration, event.tuplet);
    cursor = targetTicks + Math.round(effective.numerator * divisions * 4 / effective.denominator);
  }
  return { xml, cursor };
}
function canonicalVoiceIdentifier(voice, fallbackVoiceNumber, diagnostics) {
  const suffix = /-(\d+)$/.exec(voice.id)?.[1];
  if (suffix !== void 0)
    return suffix;
  diagnostics.push({ severity: "warning", code: "EXPORT_VOICE_ID_CANONICALIZED", message: `Voice ${voice.id} does not have a canonical numeric suffix; exported voice identifier ${fallbackVoiceNumber} was used` });
  return String(fallbackVoiceNumber);
}
function noteXml(event, pitch, ticks, voice, staff, chordTone, chordTie) {
  const pitchXml = event.kind === "unpitched" ? `<unpitched><display-step>${event.displayStep}</display-step><display-octave>${event.displayOctave}</display-octave></unpitched>${event.instrumentId === void 0 ? "" : `<instrument id="${escapeXml2(event.instrumentId)}"/>`}` : pitch === null ? "<rest/>" : `<pitch><step>${pitch.step}</step>${pitch.alter === 0 ? "" : `<alter>${pitch.alter}</alter>`}<octave>${pitch.octave}</octave></pitch>`;
  const chordXml = chordTone ? "<chord/>" : "";
  const tieFlags = chordTie ?? event;
  const ties = "tieStart" in tieFlags && tieFlags.tieStart ? '<tie type="start"/>' : "";
  const tieStop = "tieStop" in tieFlags && tieFlags.tieStop ? '<tie type="stop"/>' : "";
  const beams = event.kind === "note" || event.kind === "chord" || event.kind === "rest" ? (event.beamMarkers ?? []).map((beam) => `<beam number="${beam.number}">${beam.value}</beam>`).join("") : "";
  const notations = [];
  if (ties || tieStop)
    notations.push(`<tied type="${ties ? "start" : "stop"}"/>`, ...ties && tieStop ? ['<tied type="stop"/>'] : []);
  if (event.tuplet !== void 0)
    notations.push(`<tuplet type="start"><tuplet-actual><tuplet-number>${event.tuplet.actual}</tuplet-number></tuplet-actual><tuplet-normal><tuplet-number>${event.tuplet.normal}</tuplet-number></tuplet-normal></tuplet>`);
  const articulations = "articulations" in event ? event.articulations ?? [] : [];
  const articulationPlacement = "articulationPlacement" in event ? event.articulationPlacement : void 0;
  if (articulations.length > 0 || articulationPlacement !== void 0)
    notations.push(`<articulations${articulationPlacement === void 0 ? "" : ` placement="${articulationPlacement}"`}>${articulations.map((item) => /^[A-Za-z_][A-Za-z0-9_.-]*$/.test(item) ? `<${item}/>` : `<other-articulation>${escapeXml2(item)}</other-articulation>`).join("")}</articulations>`);
  const lyricSyllables = "lyricSyllables" in event ? event.lyricSyllables ?? [] : [];
  const lyrics = lyricSyllables.length > 0 ? lyricSyllables.map((lyric) => `<lyric number="${escapeXml2(lyric.verse)}">${lyric.syllabic === void 0 ? "" : `<syllabic>${lyric.syllabic}</syllabic>`}<text>${escapeXml2(lyric.text)}</text>${lyric.elision === void 0 ? "" : `<elision>${escapeXml2(lyric.elision)}</elision>`}${lyric.extend === void 0 ? "" : `<extend type="${lyric.extend}"/>`}</lyric>`).join("") : "lyrics" in event ? (event.lyrics ?? []).map((text4) => `<lyric><text>${escapeXml2(text4)}</text></lyric>`).join("") : "";
  const text3 = "text" in event && event.text ? `<text>${escapeXml2(event.text)}</text>` : "";
  const tabPositions = event.kind === "note" ? event.tablature === void 0 ? [] : [event.tablature] : event.kind === "chord" ? event.tablaturePositions ?? [] : [];
  if (tabPositions.length > 0)
    for (const position of tabPositions) {
      const techniques = (position.techniques ?? []).map((technique) => technique === "bend" ? `<bend><bend-alter>1</bend-alter></bend>` : `<${technique} type="start"/>`).join("");
      notations.push(`<technical><string>${position.string}</string><fret>${position.fret}</fret>${techniques}</technical>`);
    }
  const stringTechniques = event.kind === "note" || event.kind === "chord" ? event.stringTechniques ?? [] : [];
  if (stringTechniques.length > 0) {
    const techniques = stringTechniques.map((technique) => technique === "natural-harmonic" ? "<harmonic><natural/></harmonic>" : `<${technique}/>`).join("");
    notations.push(`<technical>${techniques}</technical>`);
  }
  const notationXml = notations.length > 0 ? `<notations>${notations.join("")}</notations>` : "";
  return `<note>${chordXml}${pitchXml}<duration>${ticks}</duration>${ties}${tieStop}<voice>${escapeXml2(voice)}</voice>${beams}${notationXml}${text3}${lyrics}<staff>${staff}</staff></note>`;
}
function graceNoteXml(grace, voice, staff, divisions, diagnostics) {
  const pitch = grace.pitch;
  const slash = grace.slash === void 0 ? "" : ` slash="${grace.slash ? "yes" : "no"}"`;
  const previous = grace.stealTimePrevious === void 0 ? "" : ` steal-time-previous="${grace.stealTimePrevious}"`;
  const following = grace.stealTimeFollowing === void 0 ? "" : ` steal-time-following="${grace.stealTimeFollowing}"`;
  let makeTime = "";
  if (grace.makeTime !== void 0) {
    const exactTicks = grace.makeTime.numerator * divisions * 4 / grace.makeTime.denominator;
    const ticks = Math.round(exactTicks);
    if (Math.abs(exactTicks - ticks) > 1e-12)
      diagnostics.push({ severity: "warning", code: "EXPORT_GRACE_MAKE_TIME_ROUNDED", message: "Grace-note make-time was rounded to the selected MusicXML divisions" });
    makeTime = ` make-time="${ticks}"`;
  }
  return `<note><grace${slash}${previous}${following}${makeTime}/><pitch><step>${pitch.step}</step>${pitch.alter === 0 ? "" : `<alter>${pitch.alter}</alter>`}<octave>${pitch.octave}</octave></pitch><voice>${escapeXml2(voice)}</voice><staff>${staff}</staff></note>`;
}
function directionXml(directions, navigationControls, hairpins, measureTempo, staff, divisions, diagnostics) {
  const hasMatchingTempo = measureTempo !== void 0 && directions.some((direction) => direction.kind === "tempo" && Number(direction.value) === measureTempo.beatsPerMinute);
  const tempoDirection = measureTempo !== void 0 && !hasMatchingTempo ? [{ id: "export-tempo", kind: "tempo", value: String(measureTempo.beatsPerMinute) }] : [];
  const directionMarkup = [...tempoDirection, ...directions].map((direction) => {
    const placement = direction.placement === void 0 ? "" : ` placement="${direction.placement}"`;
    if (direction.kind === "tempo") {
      const bpm = Number(direction.value);
      if (!Number.isFinite(bpm) || bpm <= 0) {
        diagnostics.push({ severity: "warning", code: "EXPORT_INVALID_TEMPO_DIRECTION", message: `Direction ${direction.id} has a non-numeric tempo value and was exported as words` });
        return `<direction${placement}><direction-type><words>${escapeXml2(direction.value)}</words></direction-type><staff>${staff}</staff></direction>`;
      }
      const beatUnit = measureTempo?.beatsPerMinute === bpm ? measureTempo.beatUnit : 4;
      const beatUnitName = { 1: "whole", 2: "half", 4: "quarter", 8: "eighth", 16: "16th", 32: "32nd" }[beatUnit];
      if (beatUnitName === void 0)
        diagnostics.push({ severity: "warning", code: "EXPORT_UNSUPPORTED_TEMPO_UNIT", message: `Tempo beat unit ${beatUnit} is not directly supported; quarter note used` });
      return `<direction${placement}><direction-type><metronome><beat-unit>${beatUnitName ?? "quarter"}</beat-unit><per-minute>${bpm}</per-minute></metronome></direction-type><sound tempo="${bpm}"/><staff>${staff}</staff></direction>`;
    }
    if (direction.kind === "navigation") {
      if (direction.value !== "segno" && direction.value !== "coda") {
        diagnostics.push({ severity: "warning", code: "EXPORT_INVALID_NAVIGATION_MARK", message: `Direction ${direction.id} has an unsupported navigation mark and was omitted` });
        return "";
      }
      const targetId = direction.targetId === void 0 ? "" : ` ${direction.value}="${escapeXml2(direction.targetId)}"`;
      return `<direction${placement}><direction-type><${direction.value}/></direction-type>${targetId.length === 0 ? "" : `<sound${targetId}/>`}<staff>${staff}</staff></direction>`;
    }
    if (direction.kind === "dynamic" && /^(pppp|ppp|pp|p|mp|mf|f|ff|fff|ffff|sf|sfp|sfpp|fp|rf|rfz|sfz|sffz|fz|n|pf)$/.test(direction.value))
      return `<direction${placement}><direction-type><dynamics><${direction.value}/></dynamics></direction-type><staff>${staff}</staff></direction>`;
    if (direction.kind === "dynamic")
      return `<direction${placement}><direction-type><dynamics><other-dynamics>${escapeXml2(direction.value)}</other-dynamics></dynamics></direction-type><staff>${staff}</staff></direction>`;
    return `<direction${placement}><direction-type><words>${escapeXml2(direction.value)}</words></direction-type><staff>${staff}</staff></direction>`;
  }).join("");
  const hairpinMarkup = hairpins.map(({ hairpin, mode }) => {
    const positionTicks = (position) => {
      const exact = position.numerator * divisions * 4 / position.denominator;
      const ticks = Math.round(exact);
      if (Math.abs(ticks - exact) > 1e-12)
        diagnostics.push({ severity: "warning", code: "EXPORT_HAIRPIN_OFFSET_ROUNDED", message: `Hairpin ${hairpin.id} endpoint was rounded to the selected MusicXML divisions` });
      return ticks;
    };
    const placement = hairpin.placement === void 0 ? "" : ` placement="${hairpin.placement}"`;
    const start = mode === "stop" ? "" : `<direction${placement}><direction-type><wedge type="${hairpin.type}" number="${hairpin.number}"/></direction-type><offset>${positionTicks(hairpin.startPosition)}</offset><staff>${staff}</staff></direction>`;
    const stop = mode === "start" ? "" : `<direction${placement}><direction-type><wedge type="stop" number="${hairpin.number}"/></direction-type><offset>${positionTicks(hairpin.endPosition)}</offset><staff>${staff}</staff></direction>`;
    return start + stop;
  }).join("");
  const controlMarkup = navigationControls.map((control) => {
    const sound = control.kind === "da-capo" ? 'dacapo="yes"' : control.kind === "fine" ? 'fine="yes"' : control.kind === "dal-segno" ? `dalsegno="${escapeXml2(control.targetId ?? "segno")}"` : `tocoda="${escapeXml2(control.targetId ?? "coda")}"`;
    return `<direction><sound ${sound}/><staff>${staff}</staff></direction>`;
  }).join("");
  return directionMarkup + hairpinMarkup + controlMarkup;
}
function escapeXml2(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
function gcd(a, b) {
  while (b !== 0)
    [a, b] = [b, a % b];
  return a || 1;
}
function lcm(a, b) {
  return Math.abs(a * b) / gcd(a, b);
}

// dist/export/midi.js
var PPQ = 480;
function exportMidi(document) {
  const diagnostics = [];
  const tracks = document.parts.map((part, index) => exportPart(part, index, diagnostics));
  const header = new Uint8Array(14);
  text(header, 0, "MThd");
  u32(header, 4, 6);
  u16(header, 8, tracks.length > 1 ? 1 : 0);
  u16(header, 10, tracks.length);
  u16(header, 12, PPQ);
  const chunks = [header, ...tracks.map((track) => {
    const chunk = new Uint8Array(8 + track.length);
    text(chunk, 0, "MTrk");
    u32(chunk, 4, track.length);
    chunk.set(track, 8);
    return chunk;
  })];
  const data = concat(chunks);
  return { data, diagnostics };
}
function exportPart(part, partIndex, diagnostics) {
  const percussion = part.instrument?.family === "percussion" || part.staves.some((staff) => staff.measures.some((measure) => measure.clef.sign === "percussion"));
  const channel = percussion ? 9 : midiChannel(partIndex);
  const events = [];
  let maxTick = 0;
  for (const [staffIndex, staff] of part.staves.entries()) {
    if (staffIndex > 0)
      diagnostics.push({ severity: "warning", code: "MIDI_EXPORT_STAFF_OMITTED", message: `Part ${part.id} has additional staff ${staff.id}; bounded MIDI export uses the first staff` });
    if (staffIndex > 0)
      continue;
    for (const measure of staff.measures) {
      if (measure.meter.beats !== 4 || measure.meter.beatUnit !== 4)
        diagnostics.push({ severity: "warning", code: "MIDI_EXPORT_METER_APPROXIMATED", message: `Measure ${measure.id} meter is approximated as 4/4 for MIDI export` });
      const measureStart = (measure.number - 1) * PPQ * 4;
      for (const voice of measure.voices)
        for (const event of voice.events) {
          if (event.kind === "rest")
            continue;
          const onset = event.onsetPosition === void 0 ? event.onset ?? 0 : timingPositionValue(event.onsetPosition);
          const start = Math.max(0, Math.round(measureStart + onset * PPQ * 4));
          const length = Math.max(1, Math.round(durationWhole(event) * PPQ * 4));
          const notes = event.kind === "note" ? [pitchMidi2(event.pitch)] : event.kind === "chord" ? event.pitches.map(pitchMidi2) : event.kind === "unpitched" ? [percussionMidi(event.instrumentId)] : [];
          for (const note of notes) {
            if (note === null) {
              diagnostics.push({ severity: "warning", code: "MIDI_EXPORT_PERCUSSION_UNSUPPORTED", message: `Event ${event.id} has no bounded percussion MIDI mapping and was omitted` });
              continue;
            }
            events.push({ tick: start, note, end: start + length, velocity: 96 });
            maxTick = Math.max(maxTick, start + length);
          }
        }
    }
  }
  const bytes = [];
  addVlq(bytes, 0);
  addMeta(bytes, 3, new TextEncoder().encode(part.name));
  const tempo = firstTempo(part);
  if (tempo !== void 0) {
    addVlq(bytes, 0);
    bytes.push(255, 81, 3, tempo >> 16 & 255, tempo >> 8 & 255, tempo & 255);
  }
  const midiEvents = events.flatMap((event) => [{ tick: event.tick, order: 1, bytes: [144 | channel, event.note, event.velocity] }, { tick: event.end, order: 0, bytes: [128 | channel, event.note, 0] }]).sort((a, b) => a.tick - b.tick || a.order - b.order || a.bytes[1] - b.bytes[1]);
  let cursor = 0;
  for (const event of midiEvents) {
    addVlq(bytes, event.tick - cursor);
    bytes.push(...event.bytes);
    cursor = event.tick;
  }
  addVlq(bytes, Math.max(0, maxTick - cursor));
  bytes.push(255, 47, 0);
  return Uint8Array.from(bytes);
}
function durationWhole(event) {
  return event.duration.numerator / event.duration.denominator;
}
function firstTempo(part) {
  const tempo = part.staves[0]?.measures.find((measure) => measure.tempo)?.tempo;
  if (tempo === void 0)
    return void 0;
  return Math.max(1, Math.min(16777215, Math.round(6e7 / tempo.beatsPerMinute)));
}
function midiChannel(index) {
  const candidate = index % 15;
  return candidate >= 9 ? candidate + 1 : candidate;
}
function pitchMidi2(pitch) {
  const semitones = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  return Math.max(0, Math.min(127, (pitch.octave + 1) * 12 + (semitones[pitch.step] ?? 0) + pitch.alter));
}
function percussionMidi(id) {
  const map = { "midi-kick": 36, "midi-snare": 38, "midi-closed-hi-hat": 42, "midi-low-tom": 45, "midi-open-hi-hat": 46, "midi-crash": 49, "midi-high-tom": 50, "midi-ride": 51, "midi-tambourine": 54, "midi-cowbell": 56, "midi-triangle": 81 };
  return id === void 0 ? null : map[id] ?? null;
}
function addMeta(bytes, type, data) {
  bytes.push(255, type);
  addVlq(bytes, data.length);
  bytes.push(...data);
}
function addVlq(bytes, value) {
  let buffer = value & 127;
  while ((value >>= 7) > 0)
    buffer = buffer << 8 | (value & 127 | 128);
  for (; ; ) {
    bytes.push(buffer & 255);
    if ((buffer & 128) === 0)
      break;
    buffer >>= 8;
  }
}
function concat(chunks) {
  const result2 = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    result2.set(chunk, offset);
    offset += chunk.length;
  }
  return result2;
}
function text(bytes, offset, value) {
  for (let index = 0; index < value.length; index += 1)
    bytes[offset + index] = value.charCodeAt(index);
}
function u16(bytes, offset, value) {
  bytes[offset] = value >> 8 & 255;
  bytes[offset + 1] = value & 255;
}
function u32(bytes, offset, value) {
  bytes[offset] = value >>> 24 & 255;
  bytes[offset + 1] = value >>> 16 & 255;
  bytes[offset + 2] = value >>> 8 & 255;
  bytes[offset + 3] = value & 255;
}

// dist/music/navigation.js
function traverseScore(document, options = {}) {
  const parts = document.parts.map((part) => traversePart(part, options));
  const diagnostics = parts.flatMap(({ diagnostics: diagnostics2 }) => diagnostics2);
  const reference = parts[0]?.visits.map(({ measureNumber, iteration }) => `${measureNumber}:${iteration}`).join(",");
  if (reference !== void 0 && parts.slice(1).some(({ visits }) => visits.map(({ measureNumber, iteration }) => `${measureNumber}:${iteration}`).join(",") !== reference)) {
    diagnostics.push({ severity: "warning", code: "NAVIGATION_PARTS_OUT_OF_SYNC", message: "Parts produce different measure/iteration traversal sequences; synchronized playback requires matching navigation structure" });
  }
  return { parts, diagnostics };
}
function buildPlaybackPlan(document, options = {}) {
  const traversal = traverseScore(document, options);
  const parts = document.parts.map((part, partIndex) => {
    const source = traversal.parts[partIndex];
    if (source === void 0)
      return { partId: part.id, visits: [], staffPlans: [], diagnostics: [] };
    const canonicalVisits = source.visits.map((visit, sequence) => ({ ...visit, sequence, partId: part.id, staffId: source.staffId }));
    const staffTraversals = source.staffTraversals ?? [{ staffId: source.staffId, visits: source.visits, targets: source.targets, diagnostics: [] }];
    const staffPlans = part.staves.map((staff, staffIndex) => {
      const staffTraversal = staffTraversals[staffIndex] ?? staffTraversals[0];
      if (staffTraversal === void 0)
        return { staffId: staff.id, visits: [], reconciled: false, diagnostics: [] };
      const samePath = visitSignature(staffTraversal.visits) === visitSignature(source.visits);
      const reconciliation = samePath ? { visits: staffTraversal.visits.map((visit, sequence) => ({ ...visit, sequence, partId: part.id, staffId: staff.id })), diagnostics: [] } : reconcileStaffVisits(part.id, staff, canonicalVisits, staffTraversal.visits);
      return { staffId: staff.id, visits: reconciliation.visits, reconciled: !samePath, diagnostics: reconciliation.diagnostics };
    });
    const diagnostics = source.diagnostics.concat(staffPlans.flatMap(({ diagnostics: staffDiagnostics }) => staffDiagnostics)).concat(staffPlans.some(({ reconciled }) => reconciled) ? [{
      severity: "warning",
      code: "NAVIGATION_STAVES_RECONCILED",
      message: `Part ${part.id} secondary staff navigation was reconciled to the canonical primary-staff path`
    }] : []);
    return { partId: part.id, visits: canonicalVisits, staffPlans, diagnostics };
  });
  return { parts, diagnostics: parts.flatMap(({ diagnostics }) => diagnostics) };
}
function reconcileStaffVisits(partId, staff, canonicalVisits, staffVisits) {
  const occurrences = /* @__PURE__ */ new Map();
  const sourceByNumber = /* @__PURE__ */ new Map();
  const diagnostics = [];
  for (const visit of staffVisits) {
    const values = sourceByNumber.get(visit.measureNumber) ?? [];
    values.push(visit);
    sourceByNumber.set(visit.measureNumber, values);
  }
  const visits = canonicalVisits.map((canonical, sequence) => {
    const occurrence = occurrences.get(canonical.measureNumber) ?? 0;
    occurrences.set(canonical.measureNumber, occurrence + 1);
    const matching = sourceByNumber.get(canonical.measureNumber)?.[occurrence];
    const fallback = staff.measures[canonical.measureNumber - 1];
    if (matching === void 0 && fallback === void 0)
      diagnostics.push({
        severity: "error",
        code: "NAVIGATION_STAFF_MEASURE_NOT_FOUND",
        message: `Part ${partId} staff ${staff.id} cannot reconcile canonical measure ${canonical.measureNumber}`
      });
    return {
      ...canonical,
      sequence,
      staffId: staff.id,
      measureId: matching?.measureId ?? fallback?.id ?? canonical.measureId
    };
  });
  return { visits, diagnostics };
}
function traversePart(part, options) {
  const staff = part.staves[0];
  if (staff === void 0) {
    const diagnostic2 = { severity: "error", code: "NAVIGATION_PART_WITHOUT_STAFF", message: `Part ${part.id} has no staff for navigation traversal` };
    return { partId: part.id, staffId: "", visits: [], targets: [], diagnostics: [diagnostic2] };
  }
  const staffTraversals = part.staves.map((candidate) => traverseStaff(part, candidate, options));
  const primary = staffTraversals[0];
  const diagnostics = [...new Map(staffTraversals.flatMap(({ diagnostics: staffDiagnostics }) => staffDiagnostics).map((diagnostic2) => [
    `${diagnostic2.severity}:${diagnostic2.code}:${diagnostic2.message}`,
    diagnostic2
  ])).values()];
  const primarySignature = visitSignature(primary.visits);
  for (const other of staffTraversals.slice(1)) {
    if (visitSignature(other.visits) !== primarySignature)
      diagnostics.push({
        severity: "warning",
        code: "NAVIGATION_STAVES_OUT_OF_SYNC",
        message: `Part ${part.id} staves ${primary.staffId} and ${other.staffId} produce different measure/iteration traversal sequences`
      });
  }
  return {
    partId: part.id,
    staffId: primary.staffId,
    visits: primary.visits,
    targets: primary.targets,
    diagnostics,
    ...staffTraversals.length > 1 ? { staffTraversals } : {}
  };
}
function traverseStaff(part, staff, options) {
  const measures = staff.measures;
  const targets = measures.flatMap((measure) => (measure.directions ?? []).filter((direction) => direction.kind === "navigation" && (direction.value === "segno" || direction.value === "coda")).map((direction) => ({ kind: direction.value, ...direction.targetId === void 0 ? {} : { targetId: direction.targetId }, directionId: direction.id, measureId: measure.id, measureNumber: measure.number })));
  const diagnostics = [];
  if (measures.length === 0)
    return { staffId: staff.id, visits: [], targets, diagnostics };
  let index = 0;
  if (options.startAt === "segno") {
    const segno = targets.find(({ kind }) => kind === "segno");
    if (segno === void 0)
      diagnostics.push({ severity: "warning", code: "NAVIGATION_SEGNO_TARGET_NOT_FOUND", message: `Part ${part.id} requested segno start but has no segno target` });
    else
      index = measures.findIndex(({ id }) => id === segno.measureId);
  }
  const visits = [];
  const repeatStart = /* @__PURE__ */ new Map();
  const usedJumpControls = /* @__PURE__ */ new Set();
  let iteration = 1;
  let steps2 = 0;
  let navigationJumped = false;
  let codaTaken = false;
  let stoppedAtFine = false;
  const maxSteps = options.maxSteps ?? Math.max(32, measures.length * 8);
  while (index >= 0 && index < measures.length && steps2 < maxSteps) {
    const measure = measures[index];
    if (measure === void 0)
      break;
    const ending = endingAt(measure, "start");
    if (ending !== void 0 && iteration > endingNumber(ending.number)) {
      const closingIndex = findEndingClose(measures, index, ending.number);
      if (closingIndex >= index) {
        index = closingIndex + 1;
        continue;
      }
      diagnostics.push({ severity: "error", code: "NAVIGATION_ENDING_TARGET_NOT_FOUND", message: `Part ${part.id} ending ${ending.number} has no closing boundary` });
      break;
    }
    visits.push({ measureId: measure.id, measureNumber: measure.number, iteration });
    steps2 += 1;
    const controls = measure.navigationControls ?? [];
    if (navigationJumped && controls.some(({ kind }) => kind === "fine")) {
      stoppedAtFine = true;
      break;
    }
    if (navigationJumped && !codaTaken) {
      const toCoda = controls.find(({ kind }) => kind === "to-coda");
      if (toCoda !== void 0) {
        const target = resolveTarget(targets, "coda", toCoda.targetId);
        if (target === void 0)
          diagnostics.push({ severity: "warning", code: "NAVIGATION_CODA_TARGET_NOT_FOUND", message: `Part ${part.id} requested coda target ${toCoda.targetId ?? "(first)"} but none matched` });
        else {
          index = measures.findIndex(({ id }) => id === target.measureId);
          codaTaken = true;
          continue;
        }
      }
    }
    const jumpControls = controls.filter(({ kind }) => kind === "da-capo" || kind === "dal-segno");
    if (jumpControls.length > 1)
      diagnostics.push({ severity: "warning", code: "MULTIPLE_NAVIGATION_JUMPS", message: `Part ${part.id} has multiple D.C./D.S. controls in measure ${measure.number}; only the first is used` });
    const control = jumpControls.find((candidate) => !usedJumpControls.has(controlKey(index, candidate)));
    if (control !== void 0) {
      usedJumpControls.add(controlKey(index, control));
      let destination = 0;
      let validTarget = true;
      if (control.kind === "dal-segno") {
        const target = resolveTarget(targets, "segno", control.targetId);
        if (target === void 0) {
          diagnostics.push({ severity: "warning", code: "NAVIGATION_SEGNO_TARGET_NOT_FOUND", message: `Part ${part.id} requested segno target ${control.targetId ?? "(first)"} but none matched` });
          validTarget = false;
        } else
          destination = measures.findIndex(({ id }) => id === target.measureId);
      }
      if (validTarget) {
        navigationJumped = true;
        codaTaken = false;
        repeatStart.clear();
        iteration = 1;
        index = destination;
        continue;
      }
    }
    const backward = (measure.barlines ?? []).find(({ repeat }) => repeat?.direction === "backward")?.repeat;
    if (backward !== void 0) {
      const startIndex = findRepeatStart(measures, index);
      if (startIndex < 0) {
        diagnostics.push({ severity: "error", code: "NAVIGATION_REPEAT_WITHOUT_START", message: `Part ${part.id} has a backward repeat without a forward repeat start` });
        break;
      }
      const times = backward.times ?? 2;
      const completed = repeatStart.get(startIndex) ?? 1;
      if (completed < times) {
        const nextIteration = completed + 1;
        repeatStart.set(startIndex, nextIteration);
        iteration = nextIteration;
        index = startIndex;
        continue;
      }
    }
    index += 1;
  }
  if (steps2 >= maxSteps && index < measures.length && !stoppedAtFine)
    diagnostics.push({ severity: "error", code: "NAVIGATION_STEP_LIMIT", message: `Part ${part.id} navigation exceeded the bounded step limit of ${maxSteps}` });
  return { staffId: staff.id, visits, targets, diagnostics };
}
function visitSignature(visits) {
  return visits.map(({ measureNumber, iteration }) => `${measureNumber}:${iteration}`).join(",");
}
function resolveTarget(targets, kind, targetId) {
  return targets.find((target) => target.kind === kind && (targetId === void 0 || target.targetId === targetId));
}
function controlKey(index, control) {
  return `${index}:${control.kind}:${control.targetId ?? ""}`;
}
function endingAt(measure, type) {
  return (measure.barlines ?? []).find((barline) => barline.ending?.type === type)?.ending;
}
function endingNumber(value) {
  const parsed = Number.parseInt(value.split(/[ ,]+/u)[0] ?? "", 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}
function findEndingClose(measures, start, number) {
  for (let index = start; index < measures.length; index += 1) {
    const measure = measures[index];
    if (measure === void 0)
      continue;
    const ending = endingAt(measure, "stop") ?? endingAt(measure, "discontinue");
    if (ending?.number === number)
      return index;
  }
  return -1;
}
function findRepeatStart(measures, end) {
  for (let index = end; index >= 0; index -= 1) {
    const measure = measures[index];
    if (measure !== void 0 && (measure.barlines ?? []).some(({ repeat }) => repeat?.direction === "forward"))
      return index;
  }
  return -1;
}

// dist/geometry/primitives.js
var NOTEHEAD_WIDTH = 1.25;
var NOTEHEAD_HEIGHT = 0.85;
var STEM_WIDTH = 0.12;
var STAFF_LINE_COUNT = 5;
var STEP_INDEX = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
function staffLineY(originY, line, staffSpace) {
  return originY + (STAFF_LINE_COUNT - line) * staffSpace;
}
function staffPositionForPitch(pitch, clef) {
  const clefLine = clef.line ?? (clef.sign === "F" ? 4 : clef.sign === "C" ? 3 : 2);
  const clefStep = clef.sign === "F" ? 3 : clef.sign === "C" ? 0 : 4;
  const clefOctave = clef.sign === "F" ? 3 : 4;
  const pitchIndex = pitch.octave * 7 + STEP_INDEX[pitch.step];
  const clefIndex = clefOctave * 7 + clefStep;
  return pitchIndex - clefIndex + (clefLine - 1) * 2;
}
function pitchY(pitch, clef, originY, staffSpace) {
  return originY + (8 - staffPositionForPitch(pitch, clef)) * (staffSpace / 2);
}
function eventX(onset, _duration, context, onsetPosition) {
  const position = onsetPosition === void 0 ? onset ?? 0 : onsetPosition.numerator / onsetPosition.denominator;
  const meter = context.meter ?? { beats: 4, beatUnit: 4 };
  const measureWholeNotes = meter.beats / meter.beatUnit;
  const normalized = Math.max(0, Math.min(1, position / measureWholeNotes));
  const minimum = context.originX + context.staffSpace * 2;
  const maximum = context.originX + context.width - context.staffSpace * 2;
  return minimum + normalized * (maximum - minimum);
}
function staffGeometry(context, sourceId) {
  const lineY = Array.from({ length: STAFF_LINE_COUNT }, (_, index) => staffLineY(context.originY, index + 1, context.staffSpace));
  const top = Math.min(...lineY);
  const bottom = Math.max(...lineY);
  return {
    kind: "staff",
    sourceId,
    lineY,
    top,
    bottom,
    bounds: { x: context.originX, y: top, width: context.width, height: bottom - top }
  };
}
function notehead(event, pitch, pitchIndex, context) {
  const x = eventX(event.onset, event.duration, context, event.onsetPosition);
  const y = pitchY(pitch, context.clef, context.originY, context.staffSpace);
  const position = staffPositionForPitch(pitch, context.clef);
  const width = NOTEHEAD_WIDTH * context.staffSpace;
  const height = NOTEHEAD_HEIGHT * context.staffSpace;
  return {
    kind: "notehead",
    sourceId: event.id,
    eventId: event.id,
    pitchIndex,
    pitch,
    center: { x, y },
    staffPosition: position,
    filled: event.duration.numerator / event.duration.denominator < 1 / 2,
    bounds: { x: x - width / 2, y: y - height / 2, width, height }
  };
}
function graceNotehead(event, grace, index, count, context, horizontalShift = 0) {
  const x = eventX(event.onset, event.duration, context, event.onsetPosition) - (count - index) * context.staffSpace * 0.8 - horizontalShift;
  const y = pitchY(grace.pitch, context.clef, context.originY, context.staffSpace);
  const position = staffPositionForPitch(grace.pitch, context.clef);
  const width = NOTEHEAD_WIDTH * context.staffSpace * 0.62;
  const height = NOTEHEAD_HEIGHT * context.staffSpace * 0.62;
  return {
    kind: "notehead",
    sourceId: `${event.id}-grace-${index + 1}`,
    eventId: event.id,
    pitchIndex: -(index + 1),
    pitch: grace.pitch,
    center: { x, y },
    staffPosition: position,
    filled: true,
    grace: true,
    graceSlash: grace.slash === true,
    bounds: { x: x - width / 2, y: y - height / 2, width, height }
  };
}
function unpitchedNotehead(event, context) {
  const pitch = { step: event.displayStep, alter: 0, octave: event.displayOctave };
  const x = eventX(event.onset, event.duration, context, event.onsetPosition);
  const mapping = event.instrumentId === void 0 ? void 0 : context.percussionInstruments?.get(event.instrumentId);
  const position = mapping?.staffPosition ?? staffPositionForPitch(pitch, context.clef);
  const y = context.originY + (8 - position) * (context.staffSpace / 2);
  const width = NOTEHEAD_WIDTH * context.staffSpace;
  const height = NOTEHEAD_HEIGHT * context.staffSpace;
  return {
    kind: "notehead",
    sourceId: event.id,
    eventId: event.id,
    pitchIndex: 0,
    pitch,
    center: { x, y },
    staffPosition: position,
    filled: event.duration.numerator / event.duration.denominator < 1 / 2,
    unpitched: true,
    ...event.instrumentId === void 0 ? {} : { instrumentId: event.instrumentId },
    ...mapping === void 0 ? {} : { noteheadShape: mapping.notehead, stemDirection: mapping.stemDirection },
    bounds: { x: x - width / 2, y: y - height / 2, width, height }
  };
}
function stemForNotehead(head, direction, staffSpace) {
  const x = direction === "up" ? head.bounds.x + head.bounds.width - STEM_WIDTH : head.bounds.x;
  const startY = direction === "up" ? head.bounds.y : head.bounds.y + head.bounds.height;
  const endY = direction === "up" ? startY - staffSpace * 3.5 : startY + staffSpace * 3.5;
  const minY = Math.min(startY, endY);
  return {
    kind: "stem",
    sourceId: head.sourceId,
    eventId: head.eventId,
    pitchIndex: head.pitchIndex,
    direction,
    start: { x, y: startY },
    end: { x, y: endY },
    bounds: { x, y: minY, width: STEM_WIDTH * staffSpace, height: Math.abs(endY - startY) }
  };
}
function restGeometry(event, context) {
  const x = eventX(event.onset, event.duration, context, event.onsetPosition);
  const value = event.duration.numerator / event.duration.denominator;
  const y = value >= 1 ? context.originY + context.staffSpace * 2 : value >= 0.5 ? context.originY + context.staffSpace * 1.5 : context.originY + context.staffSpace * 2;
  const width = context.staffSpace * (value >= 1 ? 1.2 : 0.9);
  const height = context.staffSpace * (value >= 1 ? 0.55 : 0.75);
  return {
    kind: "rest",
    sourceId: event.id,
    eventId: event.id,
    center: { x, y },
    duration: event.duration,
    bounds: { x: x - width / 2, y: y - height / 2, width, height }
  };
}
function accidentalGeometry(head, context) {
  if (head.pitch.alter === 0)
    return void 0;
  const width = context.staffSpace * 0.65;
  return {
    kind: "accidental",
    sourceId: head.sourceId,
    eventId: head.eventId,
    pitchIndex: head.pitchIndex,
    alter: head.pitch.alter,
    center: { x: head.bounds.x - width * 0.65, y: head.center.y },
    bounds: { x: head.bounds.x - width * 1.3, y: head.center.y - context.staffSpace * 0.55, width, height: context.staffSpace * 1.1 }
  };
}
function eventAnchor(head) {
  return {
    eventId: head.eventId,
    x: head.center.x,
    y: head.center.y,
    width: head.bounds.width,
    staffPosition: "staffPosition" in head ? head.staffPosition : 0
  };
}

// dist/geometry/marks.js
function beamForHeads(heads, stems, sourceId, staffSpace) {
  if (heads.length < 2 || stems.length < 2)
    return void 0;
  const firstStem = stems[0];
  const lastStem = stems[stems.length - 1];
  if (firstStem === void 0 || lastStem === void 0 || firstStem.direction !== lastStem.direction)
    return void 0;
  const thickness = staffSpace * 0.35;
  const points = [
    { x: firstStem.end.x, y: firstStem.end.y },
    { x: lastStem.end.x, y: lastStem.end.y },
    { x: lastStem.end.x, y: lastStem.end.y + (firstStem.direction === "up" ? thickness : -thickness) },
    { x: firstStem.end.x, y: firstStem.end.y + (firstStem.direction === "up" ? thickness : -thickness) }
  ];
  return {
    kind: "beam",
    sourceId,
    eventIds: [...new Set(heads.map((head) => head.eventId))],
    direction: firstStem.direction,
    polygon: points,
    bounds: boundsOfPoints(points)
  };
}
function flagForStem(stem, durationDenominator, staffSpace) {
  if (durationDenominator < 8)
    return void 0;
  return flagForDuration(stem, { numerator: 1, denominator: durationDenominator }, staffSpace);
}
function flagForDuration(stem, duration2, staffSpace) {
  const value = duration2.numerator / duration2.denominator;
  if (!Number.isFinite(value) || value <= 0 || value >= 1 / 4)
    return void 0;
  const count = Math.max(1, Math.min(4, Math.ceil(Math.log2(1 / 4 / value))));
  const width = staffSpace * 0.85;
  const height = staffSpace * (0.65 + count * 0.35);
  const x = stem.end.x;
  const y = stem.direction === "up" ? stem.end.y : stem.end.y - height;
  return {
    kind: "flag",
    sourceId: stem.sourceId,
    eventId: stem.eventId,
    direction: stem.direction,
    count,
    bounds: { x, y, width, height }
  };
}
function dotForEvent(event, head, context) {
  if (head === void 0 || !isDottedDuration(event))
    return void 0;
  const radius = context.staffSpace * 0.18;
  const center = { x: head.bounds.x + head.bounds.width + radius * 2.2, y: head.center.y };
  return {
    kind: "dot",
    sourceId: event.id,
    eventId: event.id,
    center,
    bounds: { x: center.x - radius, y: center.y - radius, width: radius * 2, height: radius * 2 }
  };
}
function tieBetween(from, to, sourceId, staffSpace) {
  const start = { x: from.bounds.x + from.bounds.width, y: from.center.y + staffSpace * 0.3 };
  const end = { x: to.bounds.x, y: to.center.y + staffSpace * 0.3 };
  const minX = Math.min(start.x, end.x);
  const minY = Math.min(start.y, end.y) - staffSpace * 0.25;
  return {
    kind: "tie",
    sourceId,
    fromEventId: from.eventId,
    toEventId: to.eventId,
    start,
    end,
    bounds: { x: minX, y: minY, width: Math.abs(end.x - start.x), height: staffSpace * 0.5 }
  };
}
function slurBetween(from, to, sourceId, staffSpace) {
  const start = { x: from.bounds.x + from.bounds.width, y: from.center.y - staffSpace * 0.15 };
  const end = { x: to.bounds.x, y: to.center.y - staffSpace * 0.15 };
  const control = {
    x: (start.x + end.x) / 2,
    y: Math.min(start.y, end.y) - staffSpace * 1.1
  };
  const x = Math.min(start.x, end.x);
  const y = control.y - staffSpace * 0.08;
  const right = Math.max(start.x, end.x);
  const bottom = Math.max(start.y, end.y);
  return {
    kind: "slur",
    sourceId,
    fromEventId: from.eventId,
    toEventId: to.eventId,
    start,
    control,
    end,
    bounds: { x, y, width: right - x, height: bottom - y }
  };
}
function directionMark(direction, anchorX, context) {
  const width = Math.max(context.staffSpace, direction.value.length * context.staffSpace * 0.45);
  const y = direction.placement === "below" ? context.originY + context.staffSpace * 5.2 : context.originY - context.staffSpace * 2.2;
  return {
    kind: "direction",
    sourceId: direction.id,
    value: direction.value,
    anchor: { x: anchorX, y },
    bounds: { x: anchorX - width / 2, y: y - context.staffSpace * 0.55, width, height: context.staffSpace * 1.1 }
  };
}
function hairpinMark(hairpin, startX, endX, context) {
  const width = Math.max(context.staffSpace * 0.5, endX - startX);
  const height = context.staffSpace * 1.2;
  const centerY = hairpin.placement === "above" ? context.originY - context.staffSpace * 4.5 : context.originY + context.staffSpace * 7;
  return {
    kind: "hairpin",
    sourceId: hairpin.id,
    placement: hairpin.placement ?? "below",
    value: hairpin.type,
    anchor: { x: startX + width / 2, y: centerY },
    bounds: { x: startX, y: centerY - height / 2, width, height }
  };
}
function textMark(sourceId, value, anchorX, context, below) {
  const width = Math.max(context.staffSpace, value.length * context.staffSpace * 0.42);
  const y = below ? context.originY + context.staffSpace * 6.5 : context.originY - context.staffSpace * 3.5;
  return {
    kind: "text",
    sourceId,
    value,
    anchor: { x: anchorX, y },
    bounds: { x: anchorX - width / 2, y: y - context.staffSpace * 0.5, width, height: context.staffSpace }
  };
}
function lyricMark(sourceId, value, anchorX, context, verse = "1", verseIndex = 0) {
  const width = Math.max(context.staffSpace, value.length * context.staffSpace * 0.4);
  const y = context.originY + context.staffSpace * (7.6 + verseIndex * 1.2);
  return {
    kind: "lyric",
    sourceId,
    verse,
    value,
    anchor: { x: anchorX, y },
    bounds: { x: anchorX - width / 2, y: y - context.staffSpace * 0.5, width, height: context.staffSpace }
  };
}
function lyricExtenderMark(sourceId, fromX, toX, context, verse = "1", verseIndex = 0) {
  if (!Number.isFinite(fromX) || !Number.isFinite(toX) || toX <= fromX + context.staffSpace * 0.5)
    return void 0;
  const y = context.originY + context.staffSpace * (7.6 + verseIndex * 1.2);
  const width = toX - fromX;
  return {
    kind: "lyric",
    sourceId,
    verse,
    value: "\u203E",
    anchor: { x: fromX + width / 2, y },
    bounds: { x: fromX, y: y - context.staffSpace * 0.15, width, height: context.staffSpace * 0.3 }
  };
}
function articulationMark(sourceId, eventId, value, anchorX, index, context, placement = "above") {
  const width = context.staffSpace * Math.max(0.8, Math.min(2.2, value.length * 0.12));
  const y = placement === "above" ? context.originY - context.staffSpace * (1.8 + index * 0.7) : context.originY + context.staffSpace * (5.8 + index * 0.7);
  return {
    kind: "articulation",
    sourceId,
    eventId,
    placement,
    value,
    anchor: { x: anchorX, y },
    bounds: { x: anchorX - width / 2, y: y - context.staffSpace * 0.25, width, height: context.staffSpace * 0.5 }
  };
}
function stringTechniqueMark(sourceId, eventId, value, anchorX, index, context) {
  const mark = articulationMark(sourceId, eventId, value, anchorX, index, context);
  if (value !== "snap-pizzicato" && value !== "open-string")
    return { ...mark, kind: "technique" };
  const size = context.staffSpace * 0.7;
  return { ...mark, kind: "technique", bounds: { x: mark.anchor.x - size / 2, y: mark.anchor.y - size / 2, width: size, height: size } };
}
function noteDirection(event, context) {
  return staffPositionForPitch(event.pitch, context.clef) < 4 ? "up" : "down";
}
function isDottedDuration(event) {
  return event.duration.numerator === 3 && [8, 16, 32].includes(event.duration.denominator);
}
function boundsOfPoints(points) {
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

// dist/geometry/engraver.js
var DEFAULT_OPTIONS = { measureWidth: 180, staffSpace: 10, originX: 0, originY: 0 };
var MAX_GEOMETRY_DIAGNOSTICS = 1e3;
var MAX_COLLISION_DIAGNOSTICS_PER_MEASURE = 100;
function engraveScore(document, options = {}) {
  const resolved = { ...DEFAULT_OPTIONS, ...options };
  const diagnostics = createBoundedGeometryDiagnostics();
  const staves = [];
  let staffOffsetY = resolved.originY;
  for (const part of document.parts) {
    for (const sourceStaff of part.staves) {
      const percussionInstruments = percussionMappings(part);
      const sourceMeasures = sourceStaff.measures;
      const baseMeasures = [];
      let measureX = resolved.originX;
      for (const [measureIndex, measure] of sourceMeasures.entries()) {
        baseMeasures.push(engraveMeasureCore(measure, { ...resolved, originX: measureX, originY: staffOffsetY, percussionInstruments }, diagnostics, measureIndex === 0));
        measureX += resolved.measureWidth;
      }
      const continuedMeasures = addCrossMeasureContinuationMarks(sourceMeasures, baseMeasures, resolved.staffSpace, diagnostics);
      const spans = collectScoreSpans(sourceMeasures, continuedMeasures, resolved.staffSpace, diagnostics);
      const measures = continuedMeasures.map((measure, index) => {
        const measureSpans = spans.get(index) ?? { ties: [], slurs: [] };
        const bounds = unionBounds([measure.bounds, ...measureSpans.ties.map((item) => item.bounds), ...measureSpans.slurs.map((item) => item.bounds)]);
        return { ...measure, ties: measureSpans.ties, slurs: measureSpans.slurs, bounds };
      });
      const staffBounds = measures.length > 0 ? unionBounds(measures.map((measure) => measure.bounds)) : { x: resolved.originX, y: staffOffsetY, width: 0, height: resolved.staffSpace * 4 };
      staves.push({ staffId: sourceStaff.id, measures, bounds: staffBounds });
      staffOffsetY += resolved.staffSpace * 9;
    }
  }
  const withCrossStaffBeams = connectCrossStaffBeams(document.parts, staves, resolved.staffSpace, diagnostics);
  const reconciledStaves = resolveMultiStaffMarkCollisions(document.parts, withCrossStaffBeams, resolved.staffSpace, diagnostics);
  const scoreBounds = reconciledStaves.length > 0 ? unionBounds(reconciledStaves.map((staff) => staff.bounds)) : { x: resolved.originX, y: resolved.originY, width: 0, height: 0 };
  return { geometry: { kind: "score-geometry", staves: reconciledStaves, bounds: scoreBounds }, diagnostics };
}
function percussionMappings(part) {
  return new Map((part.instrumentDeclarations ?? []).flatMap(({ id, name }) => {
    const mapping = percussionInstrumentMapping(id, name);
    return mapping === void 0 ? [] : [[id, mapping]];
  }));
}
function resolveMultiStaffMarkCollisions(parts, sourceGeometry, staffSpace, diagnostics) {
  const geometry = sourceGeometry.map((staff) => ({ ...staff, measures: [...staff.measures] }));
  for (const part of parts) {
    const indices = part.staves.map((staff) => geometry.findIndex((candidate) => candidate.staffId === staff.id)).filter((index) => index >= 0);
    for (let pair = 1; pair < indices.length; pair += 1) {
      const upper = geometry[indices[pair - 1]];
      const lower = geometry[indices[pair]];
      if (upper === void 0 || lower === void 0)
        continue;
      const measureCount = Math.min(upper.measures.length, lower.measures.length);
      for (let measureIndex = 0; measureIndex < measureCount; measureIndex += 1) {
        const upperMarks = upper.measures[measureIndex]?.marks ?? [];
        const lowerMeasure = lower.measures[measureIndex];
        if (lowerMeasure === void 0)
          continue;
        const occupied = upperMarks.map(({ bounds }) => bounds);
        const marks = [...lowerMeasure.marks];
        let changed = false;
        for (let markIndex = 0; markIndex < marks.length; markIndex += 1) {
          const mark = marks[markIndex];
          if (mark === void 0 || !["lyric", "lyric-hyphen", "direction", "hairpin"].includes(mark.kind))
            continue;
          let candidate = mark;
          let resolved = !occupied.some((bounds) => rectanglesOverlap(candidate.bounds, bounds));
          for (let attempt = 1; !resolved && attempt <= 8; attempt += 1) {
            candidate = shiftMark(mark, 0, staffSpace * 0.75 * attempt);
            resolved = !occupied.some((bounds) => rectanglesOverlap(candidate.bounds, bounds));
          }
          if (candidate !== mark) {
            marks[markIndex] = candidate;
            changed = true;
            diagnostics.push({ severity: "warning", code: "GEOMETRY_MULTI_STAFF_MARK_RECONCILED", message: `Mark ${mark.sourceId} on staff ${lower.staffId} was shifted to avoid a neighboring staff mark` });
          }
          occupied.push(candidate.bounds);
          if (!resolved)
            diagnostics.push({ severity: "warning", code: "GEOMETRY_MULTI_STAFF_MARK_UNRESOLVED", message: `Mark ${mark.sourceId} on staff ${lower.staffId} still overlaps a neighboring staff after bounded separation` });
        }
        if (changed) {
          const bounds = unionBounds([lowerMeasure.bounds, ...marks.map(({ bounds: markBounds }) => markBounds)]);
          const measures = [...lower.measures];
          measures[measureIndex] = { ...lowerMeasure, marks, bounds };
          geometry[indices[pair]] = { ...lower, measures, bounds: unionBounds(measures.map(({ bounds: measureBounds }) => measureBounds)) };
        }
      }
    }
  }
  return geometry;
}
function connectCrossStaffBeams(parts, sourceGeometry, staffSpace, diagnostics) {
  const geometry = sourceGeometry.map((staff) => ({ ...staff, measures: [...staff.measures] }));
  const updateVoice = (staffIndex, measureIndex, voiceIndex, update, extraBounds = []) => {
    const staff = geometry[staffIndex];
    const measure = staff?.measures[measureIndex];
    const voice = measure?.voices[voiceIndex];
    if (staff === void 0 || measure === void 0 || voice === void 0)
      return;
    const voices = [...measure.voices];
    voices[voiceIndex] = update(voice);
    const bounds = unionBounds([measure.bounds, ...extraBounds]);
    const measures = [...staff.measures];
    measures[measureIndex] = { ...measure, voices, bounds };
    geometry[staffIndex] = { ...staff, measures, bounds: unionBounds(measures.map((item) => item.bounds)) };
  };
  for (const part of parts) {
    const staffIndices = part.staves.map((staff) => geometry.findIndex((item) => item.staffId === staff.id));
    if (part.staves.length < 2 || staffIndices.some((index) => index < 0))
      continue;
    const measureCount = Math.min(...part.staves.map((staff) => staff.measures.length));
    for (let measureIndex = 0; measureIndex < measureCount; measureIndex += 1) {
      const beamCandidates = /* @__PURE__ */ new Map();
      part.staves.forEach((staff, localStaffIndex) => {
        const measure = staff.measures[measureIndex];
        if (measure === void 0)
          return;
        measure.voices.forEach((voice, voiceIndex) => {
          const voiceNumber = /-(\d+)$/.exec(voice.id)?.[1] ?? voice.id;
          for (const event of voice.events) {
            if (event.kind !== "note" && event.kind !== "chord")
              continue;
            for (const marker of event.beamMarkers ?? []) {
              const key = `${voiceNumber}:${marker.number}`;
              const candidates = beamCandidates.get(key) ?? [];
              candidates.push({ staffIndex: localStaffIndex, measureIndex, voiceIndex, voiceNumber, event, marker });
              beamCandidates.set(key, candidates);
            }
          }
        });
      });
      for (const [beamKey, candidates] of beamCandidates) {
        candidates.sort((left, right) => eventOnset(left.event) - eventOnset(right.event) || left.staffIndex - right.staffIndex || left.event.id.localeCompare(right.event.id));
        let open;
        const groups = [];
        for (const candidate of candidates) {
          if (candidate.marker.value === "begin")
            open = [candidate];
          else if (candidate.marker.value === "continue")
            (open ?? (open = [])).push(candidate);
          else if (candidate.marker.value === "end") {
            const completed = [...open ?? [], candidate];
            if (completed.length > 1)
              groups.push(completed);
            open = void 0;
          }
        }
        for (const group of groups) {
          if (new Set(group.map((item) => item.staffIndex)).size < 2)
            continue;
          const sourceStaff = group.find((item) => item.event.crossStaffFrom !== void 0)?.event.crossStaffFrom;
          const homeStaffLocalIndex = sourceStaff === void 0 ? group.map((item) => item.staffIndex).sort((a, b) => group.filter((item) => item.staffIndex === b).length - group.filter((item) => item.staffIndex === a).length)[0] ?? group[0].staffIndex : Math.max(0, part.staves.findIndex((staff) => staff.id.endsWith(`-staff-${sourceStaff}`)));
          const homeMember = group.find((item) => item.staffIndex === homeStaffLocalIndex) ?? group[0];
          const homeGeometryIndex = staffIndices[homeStaffLocalIndex];
          if (homeGeometryIndex === void 0 || homeGeometryIndex < 0)
            continue;
          const renderedMembers = group.flatMap((item) => {
            const geometryStaffIndex = staffIndices[item.staffIndex];
            const measureGeometry = geometry[geometryStaffIndex ?? -1]?.measures[measureIndex];
            const voiceGeometry = measureGeometry?.voices[item.voiceIndex];
            const head = voiceGeometry?.noteheads.find((candidate) => candidate.eventId === item.event.id && !candidate.grace);
            const priorStem = voiceGeometry?.stems.find((candidate) => candidate.eventId === item.event.id);
            return head === void 0 || priorStem === void 0 || geometryStaffIndex === void 0 ? [] : [{ item, geometryStaffIndex, head, priorStem }];
          }).sort((left, right) => left.head.center.x - right.head.center.x);
          if (renderedMembers.length !== group.length) {
            diagnostics.push({ severity: "warning", code: "GEOMETRY_CROSS_STAFF_BEAM_INCOMPLETE", message: `Cross-staff beam ${beamKey} is missing one or more rendered members` });
            continue;
          }
          const homeRendered = renderedMembers.find(({ item }) => item.staffIndex === homeStaffLocalIndex) ?? renderedMembers[0];
          const direction = homeRendered.priorStem.direction;
          const beamLevel = group[0]?.marker.number ?? 1;
          const extremeY = direction === "up" ? Math.min(...renderedMembers.map(({ head }) => head.center.y)) : Math.max(...renderedMembers.map(({ head }) => head.center.y));
          const primaryBeamY = extremeY + (direction === "up" ? -1 : 1) * staffSpace * 3.5;
          const beamY = primaryBeamY + (beamLevel - 1) * (direction === "up" ? 1 : -1) * staffSpace * 0.6;
          const extendedStems = renderedMembers.map(({ head }) => {
            const stem = stemForNotehead(head, direction, staffSpace);
            const minY = Math.min(stem.start.y, beamY);
            return { ...stem, end: { x: stem.end.x, y: beamY }, bounds: { x: stem.bounds.x, y: minY, width: stem.bounds.width, height: Math.abs(beamY - stem.start.y) } };
          });
          const beam = beamForHeads(renderedMembers.map(({ head }) => head), extendedStems, `cross-staff-beam-${beamKey}-${measureIndex + 1}`, staffSpace);
          if (beam === void 0) {
            diagnostics.push({ severity: "warning", code: "GEOMETRY_CROSS_STAFF_BEAM_UNRESOLVED", message: `Cross-staff beam ${beamKey} could not resolve one consistent stem direction` });
            continue;
          }
          const memberIds = new Set(group.map((item) => item.event.id));
          if (beamLevel === 1)
            renderedMembers.forEach(({ item, geometryStaffIndex }, index) => {
              const replacement = extendedStems[index];
              if (replacement === void 0)
                return;
              updateVoice(geometryStaffIndex, measureIndex, item.voiceIndex, (voice) => ({
                ...voice,
                stems: [...voice.stems.filter((stem) => stem.eventId !== item.event.id), replacement],
                flags: voice.flags.filter((flag) => !memberIds.has(flag.eventId)),
                beams: voice.beams.filter((existing) => !existing.eventIds.some((id) => memberIds.has(id)))
              }), [replacement.bounds]);
            });
          updateVoice(homeGeometryIndex, measureIndex, homeMember.voiceIndex, (voice) => ({ ...voice, beams: [...voice.beams, beam] }), [beam.bounds]);
          const unrelatedGeometry = [];
          for (const geometryStaffIndex of new Set(renderedMembers.map(({ geometryStaffIndex: geometryStaffIndex2 }) => geometryStaffIndex2))) {
            const measureGeometry = geometry[geometryStaffIndex]?.measures[measureIndex];
            if (measureGeometry === void 0)
              continue;
            for (const voice of measureGeometry.voices) {
              unrelatedGeometry.push(...voice.noteheads.filter((head) => !head.grace && !memberIds.has(head.eventId)).map((head) => ({ sourceId: head.eventId, bounds: head.bounds })), ...voice.stems.filter((stem) => !memberIds.has(stem.eventId)).map((stem) => ({ sourceId: stem.sourceId, bounds: stem.bounds })), ...voice.rests.map((rest) => ({ sourceId: rest.eventId, bounds: rest.bounds })), ...voice.accidentals.filter((item) => !memberIds.has(item.eventId)).map((item) => ({ sourceId: item.sourceId, bounds: item.bounds })), ...voice.beams.filter((item) => !item.eventIds.some((id) => memberIds.has(id))).map((item) => ({ sourceId: item.sourceId, bounds: item.bounds })));
            }
            unrelatedGeometry.push(...measureGeometry.marks.map((mark) => ({ sourceId: mark.sourceId, bounds: mark.bounds })));
          }
          const routedGeometry = [
            { sourceId: beam.sourceId, bounds: beam.bounds },
            ...extendedStems.map((stem) => ({ sourceId: stem.sourceId, bounds: stem.bounds }))
          ];
          const collision = routedGeometry.flatMap((routed) => {
            const overlap = unrelatedGeometry.find((item) => rectanglesOverlap(routed.bounds, item.bounds));
            return overlap === void 0 ? [] : [{ routed, overlap }];
          })[0];
          if (collision !== void 0) {
            const resolved = resolveCrossStaffBeamCollision(beam, extendedStems, unrelatedGeometry, staffSpace);
            if (resolved === void 0) {
              diagnostics.push({ severity: "warning", code: "GEOMETRY_CROSS_STAFF_BEAM_COLLISION", message: `Cross-staff beam or stem ${collision.routed.sourceId} overlaps ${collision.overlap.sourceId}; bounded vertical separation was unsuccessful` });
            } else {
              renderedMembers.forEach(({ item, geometryStaffIndex }) => {
                const replacement = resolved.stems.find((stem) => stem.eventId === item.event.id);
                if (replacement === void 0)
                  return;
                updateVoice(geometryStaffIndex, measureIndex, item.voiceIndex, (voice) => ({
                  ...voice,
                  stems: voice.stems.map((stem) => stem.sourceId === replacement.sourceId ? replacement : stem)
                }), [replacement.bounds]);
              });
              updateVoice(homeGeometryIndex, measureIndex, homeMember.voiceIndex, (voice) => ({
                ...voice,
                beams: voice.beams.map((candidate) => candidate.sourceId === beam.sourceId ? resolved.beam : candidate)
              }), [resolved.beam.bounds]);
            }
          }
        }
      }
    }
  }
  return geometry;
}
function eventOnset(event) {
  return event.onsetPosition === void 0 ? event.onset ?? 0 : timingPositionValue(event.onsetPosition);
}
function resolveCrossStaffBeamCollision(beam, memberStems, obstacles, staffSpace) {
  const collides = (candidateBeam, candidateStems) => obstacles.some((obstacle) => rectanglesOverlap(candidateBeam.bounds, obstacle.bounds) || candidateStems.some((stem) => rectanglesOverlap(stem.bounds, obstacle.bounds)));
  if (!collides(beam, memberStems))
    return { beam, stems: memberStems };
  const step = staffSpace * 0.5;
  const preferredDirection = beam.direction === "up" ? -1 : 1;
  for (let attempt = 1; attempt <= 16; attempt += 1) {
    for (const direction of [preferredDirection, -preferredDirection]) {
      const shift = direction * attempt * step;
      const candidateBeam = shiftBeam(beam, shift);
      const candidateStems = memberStems.map((stem) => shiftStemEnd(stem, shift));
      const preservesStemDirection = candidateStems.every((stem) => beam.direction === "up" ? stem.end.y < stem.start.y : stem.end.y > stem.start.y);
      if (preservesStemDirection && !collides(candidateBeam, candidateStems))
        return { beam: candidateBeam, stems: candidateStems };
    }
  }
  return void 0;
}
function engraveMeasure(measure, options, diagnostics = createBoundedGeometryDiagnostics()) {
  const base = engraveMeasureCore(measure, options, diagnostics);
  const spans = collectScoreSpans([measure], [base], options.staffSpace ?? DEFAULT_OPTIONS.staffSpace, diagnostics).get(0) ?? { ties: [], slurs: [] };
  return {
    ...base,
    ties: spans.ties,
    slurs: spans.slurs,
    bounds: unionBounds([base.bounds, ...spans.ties.map((item) => item.bounds), ...spans.slurs.map((item) => item.bounds)])
  };
}
function engraveMeasureCore(measure, options, diagnostics, allowLeadingGraceOverflow = false) {
  const resolved = { ...DEFAULT_OPTIONS, ...options };
  const context = {
    originX: resolved.originX,
    originY: resolved.originY,
    width: resolved.measureWidth,
    staffSpace: resolved.staffSpace,
    clef: measure.clef,
    meter: measure.meter,
    ...resolved.percussionInstruments === void 0 ? {} : { percussionInstruments: resolved.percussionInstruments }
  };
  const staff = staffGeometry(context, measure.id);
  const voicesWithGraceSpacing = resolveCrossVoiceGraceSpacing(measure.voices.map((voice) => engraveVoice(voice, context, diagnostics)), context, diagnostics);
  const voices = resolveSameStaffBeamCollisions(voicesWithGraceSpacing, context, diagnostics);
  const marks = resolveCollisionAwareMarks(voices, collectMarks(measure, voices, context, diagnostics), context, diagnostics);
  const graceSpacedVoices = resolveGraceNoteMarkBoundarySpacing(voices, marks, context, diagnostics, allowLeadingGraceOverflow);
  const allGeometry = [
    staff,
    ...graceSpacedVoices.flatMap((voice) => [
      ...voice.noteheads,
      ...voice.stems,
      ...voice.rests,
      ...voice.accidentals,
      ...voice.dots,
      ...voice.flags,
      ...voice.beams
    ]),
    ...marks
  ];
  const bounds = unionBounds(allGeometry.map((item) => item.bounds));
  detectCollisions(graceSpacedVoices, marks, diagnostics);
  if (bounds.x < context.originX || bounds.x + bounds.width > context.originX + context.width) {
    diagnostics.push({
      severity: "warning",
      code: "GEOMETRY_MEASURE_OVERFLOW",
      message: `Measure ${measure.id} geometry extends beyond its allocated width`
    });
  }
  return { kind: "measure", sourceId: measure.id, bounds, staff, voices: graceSpacedVoices, ties: [], slurs: [], marks };
}
function resolveCrossVoiceGraceSpacing(voices, context, diagnostics) {
  const resolved = voices.map((voice) => ({
    ...voice,
    noteheads: [...voice.noteheads],
    stems: [...voice.stems],
    flags: [...voice.flags]
  }));
  const groups = voices.flatMap((voice, voiceIndex) => {
    const headsByEvent = /* @__PURE__ */ new Map();
    for (const head of voice.noteheads) {
      if (head.grace !== true)
        continue;
      const heads = headsByEvent.get(head.eventId) ?? [];
      heads.push(head);
      headsByEvent.set(head.eventId, heads);
    }
    return [...headsByEvent].map(([eventId, heads]) => ({ voiceIndex, voiceId: voice.voiceId, eventId, heads }));
  }).sort((left, right) => {
    const leftX = Math.min(...left.heads.map(({ center }) => center.x));
    const rightX = Math.min(...right.heads.map(({ center }) => center.x));
    return leftX - rightX || left.voiceId.localeCompare(right.voiceId) || left.eventId.localeCompare(right.eventId);
  });
  const placedGraceHeads = [];
  const padding = context.staffSpace * 0.08;
  for (const group of groups) {
    const fixedGeometry = voices.flatMap((voice2, voiceIndex) => voiceIndex === group.voiceIndex ? [] : [
      ...voice2.noteheads.filter((head) => head.grace !== true),
      ...voice2.rests
    ]);
    const overlapsPlaced = (heads) => heads.some((head) => [...fixedGeometry, ...placedGraceHeads].some((other) => rectanglesOverlap(expandRect(head.bounds, padding), other.bounds)));
    let displacement = 0;
    if (overlapsPlaced(group.heads)) {
      let found = false;
      const step = context.staffSpace * 0.25;
      for (let attempt = 1; attempt <= 32 && !found; attempt += 1) {
        for (const candidate of [-attempt * step, attempt * step]) {
          const shifted = group.heads.map((head) => ({
            ...head,
            center: { ...head.center, x: head.center.x + candidate },
            bounds: { ...head.bounds, x: head.bounds.x + candidate }
          }));
          const inMeasure = shifted.every((head) => head.bounds.x >= context.originX && head.bounds.x + head.bounds.width <= context.originX + context.width);
          if (inMeasure && !overlapsPlaced(shifted)) {
            displacement = candidate;
            found = true;
            break;
          }
        }
      }
      if (!found) {
        diagnostics.push({
          severity: "warning",
          code: "GEOMETRY_GRACE_CROSS_VOICE_UNRESOLVED",
          message: `Grace-note group on event ${group.eventId} in voice ${group.voiceId} still collides with geometry from another voice after bounded spacing adjustment`
        });
      }
    }
    const movedHeads = displacement === 0 ? group.heads : group.heads.map((head) => ({
      ...head,
      center: { ...head.center, x: head.center.x + displacement },
      bounds: { ...head.bounds, x: head.bounds.x + displacement }
    }));
    placedGraceHeads.push(...movedHeads);
    if (displacement === 0)
      continue;
    const sourceIds = new Set(group.heads.map(({ sourceId }) => sourceId));
    const voice = resolved[group.voiceIndex];
    if (voice === void 0)
      continue;
    resolved[group.voiceIndex] = {
      ...voice,
      noteheads: voice.noteheads.map((head) => sourceIds.has(head.sourceId) ? { ...head, center: { ...head.center, x: head.center.x + displacement }, bounds: { ...head.bounds, x: head.bounds.x + displacement } } : head),
      stems: voice.stems.map((stem) => sourceIds.has(stem.sourceId) ? { ...stem, start: { ...stem.start, x: stem.start.x + displacement }, end: { ...stem.end, x: stem.end.x + displacement }, bounds: { ...stem.bounds, x: stem.bounds.x + displacement } } : stem),
      flags: voice.flags.map((flag) => sourceIds.has(flag.sourceId) ? { ...flag, bounds: { ...flag.bounds, x: flag.bounds.x + displacement } } : flag)
    };
  }
  return resolved;
}
function resolveGraceNoteMarkBoundarySpacing(voices, marks, context, diagnostics, allowLeadingOverflow) {
  const resolved = voices.map((voice) => ({
    ...voice,
    noteheads: [...voice.noteheads],
    stems: [...voice.stems],
    flags: [...voice.flags]
  }));
  const groups = voices.flatMap((voice, voiceIndex) => {
    const headsByEvent = /* @__PURE__ */ new Map();
    for (const head of voice.noteheads) {
      if (head.grace !== true)
        continue;
      const heads = headsByEvent.get(head.eventId) ?? [];
      heads.push(head);
      headsByEvent.set(head.eventId, heads);
    }
    return [...headsByEvent].map(([eventId, heads]) => ({ voiceIndex, voiceId: voice.voiceId, eventId, heads }));
  }).sort((left, right) => Math.min(...left.heads.map(({ center }) => center.x)) - Math.min(...right.heads.map(({ center }) => center.x)) || left.voiceId.localeCompare(right.voiceId) || left.eventId.localeCompare(right.eventId));
  const padding = context.staffSpace * 0.08;
  const step = context.staffSpace * 0.25;
  const maxAttempts = 32;
  const leftLimit = context.originX - (allowLeadingOverflow ? context.staffSpace * 2 : 0);
  const rightLimit = context.originX + context.width;
  for (const group of groups) {
    const sourceIds = new Set(group.heads.map(({ sourceId }) => sourceId));
    const fixedBounds = resolved.flatMap((voice2) => [
      ...voice2.noteheads.filter((head) => !sourceIds.has(head.sourceId)),
      ...voice2.stems.filter((stem) => !sourceIds.has(stem.sourceId)),
      ...voice2.rests,
      ...voice2.accidentals,
      ...voice2.dots,
      ...voice2.flags.filter((flag) => !sourceIds.has(flag.sourceId)),
      ...voice2.beams
    ]).map(({ bounds }) => bounds).concat(marks.map(({ bounds }) => bounds));
    const principalHeads = resolved.flatMap((voice2) => voice2.noteheads.filter((head) => head.eventId === group.eventId && head.grace !== true));
    const candidateAt = (displacement2) => group.heads.map((head) => ({
      ...head,
      center: { ...head.center, x: head.center.x + displacement2 },
      bounds: { ...head.bounds, x: head.bounds.x + displacement2 }
    }));
    const acceptable = (heads) => {
      const minX = Math.min(...heads.map(({ bounds }) => bounds.x));
      const maxX = Math.max(...heads.map(({ bounds }) => bounds.x + bounds.width));
      if (minX < leftLimit || maxX > rightLimit)
        return false;
      if (principalHeads.some((principal) => heads.some((head) => head.center.x >= principal.center.x)))
        return false;
      return !heads.some((head) => fixedBounds.some((bounds) => rectanglesOverlap(expandRect(head.bounds, padding), bounds)));
    };
    let placed;
    const candidates = [0];
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1)
      candidates.push(-attempt * step, attempt * step);
    for (const displacement2 of candidates) {
      const shifted = candidateAt(displacement2);
      if (acceptable(shifted)) {
        placed = shifted;
        break;
      }
    }
    if (placed === void 0) {
      diagnostics.push({
        severity: "warning",
        code: "GEOMETRY_GRACE_PLACEMENT_UNRESOLVED",
        message: `Grace-note group on event ${group.eventId} in voice ${group.voiceId} could not clear its principal note, marks, and bounded measure area`
      });
      continue;
    }
    const displacement = placed[0] === void 0 ? 0 : placed[0].center.x - (group.heads[0]?.center.x ?? 0);
    if (displacement === 0)
      continue;
    const voice = resolved[group.voiceIndex];
    if (voice === void 0)
      continue;
    resolved[group.voiceIndex] = {
      ...voice,
      noteheads: voice.noteheads.map((head) => sourceIds.has(head.sourceId) ? { ...head, center: { ...head.center, x: head.center.x + displacement }, bounds: { ...head.bounds, x: head.bounds.x + displacement } } : head),
      stems: voice.stems.map((stem) => sourceIds.has(stem.sourceId) ? { ...stem, start: { ...stem.start, x: stem.start.x + displacement }, end: { ...stem.end, x: stem.end.x + displacement }, bounds: { ...stem.bounds, x: stem.bounds.x + displacement } } : stem),
      flags: voice.flags.map((flag) => sourceIds.has(flag.sourceId) ? { ...flag, bounds: { ...flag.bounds, x: flag.bounds.x + displacement } } : flag)
    };
    if (Math.min(...placed.map(({ bounds }) => bounds.x)) < context.originX) {
      diagnostics.push({
        severity: "warning",
        code: "GEOMETRY_GRACE_BOUNDARY_OVERFLOW",
        message: `Grace-note group on event ${group.eventId} extends before the measure; its geometry bounds retain the complete group`
      });
    }
  }
  return resolved;
}
function beamTupletSignature(event) {
  return event.tuplet === void 0 ? "none" : `${event.tuplet.actual}:${event.tuplet.normal}`;
}
function engraveVoice(voice, context, diagnostics) {
  const noteheads = [];
  const stems = [];
  const rests = [];
  const accidentals = [];
  const dots = [];
  const flags = [];
  const anchors = [];
  const restRanges = [];
  const beamInputs = [];
  let cursor = 0;
  for (const event of voice.events) {
    const onset = event.onsetPosition === void 0 ? event.onset ?? cursor : timingPositionValue(event.onsetPosition);
    const resolvedEvent = { ...event, onset };
    if (event.kind === "unpitched") {
      const head = unpitchedNotehead(resolvedEvent, context);
      noteheads.push(head);
      anchors.push(eventAnchor(head));
      const direction = head.staffPosition < 4 ? "up" : "down";
      const stem = stemForNotehead(head, direction, context.staffSpace);
      stems.push(stem);
      const effective = effectiveTimingDuration(event.duration, event.tuplet);
      const effectiveValue = timingPositionValue(effective);
      const dot = dotForEvent(resolvedEvent, head, context);
      if (dot !== void 0)
        dots.push(dot);
      const flag = flagForDuration(stem, effective, context.staffSpace);
      if (flag !== void 0)
        flags.push(flag);
      beamInputs.push({ kind: "event", event, onset, heads: [head], stem, representative: head, effectiveValue, tupletSignature: beamTupletSignature(event) });
    } else if (event.kind === "rest") {
      const rest = restGeometry(resolvedEvent, context);
      rests.push(rest);
      anchors.push(eventAnchor(rest));
      restRanges.push({
        left: rest.bounds.x - context.staffSpace * 0.5,
        right: rest.bounds.x + rest.bounds.width + context.staffSpace * 0.5
      });
      beamInputs.push({ kind: "rest", event, onset, effectiveValue: timingPositionValue(effectiveTimingDuration(event.duration, event.tuplet)), tupletSignature: beamTupletSignature(event) });
    } else {
      const pitchedEvent = resolvedEvent;
      const graceNotes = event.graceNotes ?? [];
      let graceShift = 0;
      let graceHeads = graceNotes.map((grace, index) => graceNotehead(pitchedEvent, grace, index, graceNotes.length, context));
      const conflictsWithPriorGeometry = (heads) => heads.some((head) => [...noteheads, ...rests].some((prior) => rectanglesOverlap(expandRect(head.bounds, context.staffSpace * 0.08), prior.bounds)));
      let attempts = 0;
      while (graceHeads.length > 0 && conflictsWithPriorGeometry(graceHeads) && attempts < 32) {
        const availableShift = Math.max(0, graceHeads[0].bounds.x - context.originX);
        if (availableShift <= 0)
          break;
        graceShift += Math.min(context.staffSpace * 0.25, availableShift);
        graceHeads = graceNotes.map((grace, index) => graceNotehead(pitchedEvent, grace, index, graceNotes.length, context, graceShift));
        attempts += 1;
      }
      if (conflictsWithPriorGeometry(graceHeads))
        diagnostics.push({ severity: "warning", code: "GEOMETRY_GRACE_SPACING_UNRESOLVED", message: `Grace-note group on event ${event.id} still collides with preceding geometry after local spacing adjustment` });
      for (const graceHead of graceHeads) {
        noteheads.push(graceHead);
        const graceDirection = graceHead.staffPosition < 4 ? "up" : "down";
        const graceStem = stemForNotehead(graceHead, graceDirection, context.staffSpace * 0.75);
        stems.push(graceStem);
        const graceFlag = flagForDuration(graceStem, { numerator: 1, denominator: 8 }, context.staffSpace * 0.75);
        if (graceFlag !== void 0)
          flags.push(graceFlag);
      }
      const pitches = event.kind === "note" ? [event.pitch] : event.pitches;
      const eventHeads = pitches.map((pitch, pitchIndex) => notehead(pitchedEvent, pitch, pitchIndex, context));
      noteheads.push(...eventHeads);
      const firstHead = eventHeads[0];
      if (firstHead !== void 0)
        anchors.push(eventAnchor(firstHead));
      if (firstHead === void 0) {
        beamInputs.push(null);
      } else {
        const direction = event.kind === "note" ? noteDirection(resolvedEvent, context) : firstHead.staffPosition < 4 ? "up" : "down";
        const stemHead = eventHeads.reduce((chosen, head) => {
          if (direction === "up")
            return head.staffPosition > chosen.staffPosition ? head : chosen;
          return head.staffPosition < chosen.staffPosition ? head : chosen;
        }, firstHead);
        const stem = stemForNotehead(stemHead, direction, context.staffSpace);
        stems.push(stem);
        const eventAccidentals = eventHeads.map((head) => accidentalGeometry(head, context)).filter((item) => item !== void 0);
        accidentals.push(...eventAccidentals);
        const dot = dotForEvent(resolvedEvent, firstHead, context);
        if (dot !== void 0)
          dots.push(dot);
        const effective = effectiveTimingDuration(event.duration, event.tuplet);
        const effectiveValue = timingPositionValue(effective);
        const flag = flagForDuration(stem, effective, context.staffSpace);
        if (flag !== void 0)
          flags.push(flag);
        beamInputs.push({ kind: "event", event, onset, heads: eventHeads, stem, representative: stemHead, effectiveValue, tupletSignature: beamTupletSignature(event) });
      }
    }
    cursor = onset + timingPositionValue(effectiveTimingDuration(event.duration, event.tuplet));
  }
  const resolvedPercussion = resolvePercussionCollisions(noteheads, stems, context.staffSpace);
  const beamGroups = groupBeamEvents(beamInputs, restRanges, context);
  let resolvedStems = [...resolvedPercussion.stems];
  const beams = beamGroups.flatMap((group) => {
    const beam = beamForHeads(group.map((candidate) => candidate.representative), group.map((candidate) => candidate.stem), `${voice.id}-beam-${group[0]?.event.id ?? "empty"}`, context.staffSpace);
    if (beam === void 0)
      return [];
    const memberIds = new Set(group.map((candidate) => candidate.event.id));
    const collision = resolveBeamCollision(beam, group.map((candidate) => candidate.stem), memberIds, [...noteheads, ...rests, ...accidentals], context.staffSpace, diagnostics);
    if (collision === void 0)
      return [beam];
    resolvedStems = resolvedStems.map((stem) => collision.stems.find((candidate) => candidate.eventId === stem.eventId && candidate.pitchIndex === stem.pitchIndex) ?? stem);
    return [collision.beam];
  });
  const beamedEvents = new Set(beams.flatMap((beam) => beam.eventIds));
  return {
    voiceId: voice.id,
    anchors,
    noteheads: resolvedPercussion.noteheads,
    stems: resolvedStems,
    rests,
    accidentals,
    dots,
    flags: flags.filter((flag) => !beamedEvents.has(flag.eventId)),
    beams
  };
}
function resolveBeamCollision(beam, memberStems, memberIds, obstacles, staffSpace, diagnostics) {
  const unrelated = obstacles.filter((item) => ![...memberIds].some((eventId) => item.sourceId === eventId || item.sourceId.startsWith(`${eventId}-accidental-`)));
  if (!unrelated.some((item) => rectanglesOverlap(beam.bounds, item.bounds)))
    return void 0;
  const step = staffSpace * 0.5;
  const direction = beam.direction === "up" ? -1 : 1;
  for (let attempt = 1; attempt <= 16; attempt += 1) {
    const shift = direction * attempt * step;
    const candidateBeam = shiftBeam(beam, shift);
    if (unrelated.some((item) => rectanglesOverlap(candidateBeam.bounds, item.bounds)))
      continue;
    const candidateStems = memberStems.map((stem) => shiftStemEnd(stem, shift));
    return { beam: candidateBeam, stems: candidateStems };
  }
  diagnostics.push({ severity: "warning", code: "GEOMETRY_BEAM_COLLISION_UNRESOLVED", message: `Beam ${beam.sourceId} could not be separated from unrelated geometry within 16 deterministic lanes` });
  return { beam, stems: memberStems };
}
function shiftBeam(beam, shift) {
  const polygon = beam.polygon.map((point) => ({ ...point, y: point.y + shift }));
  return { ...beam, polygon, bounds: { ...beam.bounds, y: beam.bounds.y + shift } };
}
function shiftStemEnd(stem, shift) {
  const end = { ...stem.end, y: stem.end.y + shift };
  const minY = Math.min(stem.start.y, end.y);
  return { ...stem, end, bounds: { ...stem.bounds, y: minY, height: Math.abs(end.y - stem.start.y) } };
}
function resolveSameStaffBeamCollisions(sourceVoices, context, diagnostics) {
  const voices = sourceVoices.map((voice) => ({ ...voice, stems: [...voice.stems], beams: [...voice.beams] }));
  for (const [voiceIndex, voice] of voices.entries()) {
    for (const beam of voice.beams) {
      const memberIds = new Set(beam.eventIds);
      const obstacles = voices.flatMap((candidate) => [
        ...candidate.noteheads,
        ...candidate.rests,
        ...candidate.accidentals
      ]);
      const memberStems = voice.stems.filter((stem) => memberIds.has(stem.eventId));
      const collision = resolveBeamCollision(beam, memberStems, memberIds, obstacles, context.staffSpace, diagnostics);
      if (collision === void 0)
        continue;
      const currentVoice = voices[voiceIndex];
      voices[voiceIndex] = {
        ...currentVoice,
        beams: currentVoice.beams.map((candidate) => candidate.sourceId === beam.sourceId ? collision.beam : candidate),
        stems: currentVoice.stems.map((stem) => collision.stems.find((candidate) => candidate.eventId === stem.eventId && candidate.pitchIndex === stem.pitchIndex) ?? stem)
      };
    }
  }
  return voices;
}
function resolvePercussionCollisions(noteheads, stems, staffSpace) {
  const placed = [];
  const shifts = /* @__PURE__ */ new Map();
  for (const head of noteheads) {
    if (!head.unpitched) {
      placed.push(head);
      continue;
    }
    let shift = 0;
    let candidate = head;
    for (let attempt = 0; attempt < 32; attempt += 1) {
      const overlap = placed.some((prior) => prior.unpitched && Math.abs(prior.center.x - candidate.center.x) < staffSpace * 0.2 && rectanglesOverlap(prior.bounds, candidate.bounds));
      if (!overlap)
        break;
      shift += staffSpace * 0.5;
      candidate = shiftNotehead(head, shift);
    }
    if (shift !== 0)
      shifts.set(`${head.eventId}:${head.pitchIndex}`, shift);
    placed.push(candidate);
  }
  return {
    noteheads: placed,
    stems: stems.map((stem) => {
      const shift = shifts.get(`${stem.eventId}:${stem.pitchIndex}`) ?? 0;
      return shift === 0 ? stem : shiftStem(stem, shift);
    })
  };
}
function shiftNotehead(head, shift) {
  return { ...head, center: { ...head.center, y: head.center.y + shift }, bounds: { ...head.bounds, y: head.bounds.y + shift } };
}
function shiftStem(stem, shift) {
  return { ...stem, start: { ...stem.start, y: stem.start.y + shift }, end: { ...stem.end, y: stem.end.y + shift }, bounds: { ...stem.bounds, y: stem.bounds.y + shift } };
}
function groupBeamEvents(inputs, restRanges, context) {
  const result2 = [];
  let current = [];
  const beatDuration = context.meter.beatUnit === 8 && context.meter.beats >= 6 && context.meter.beats % 3 === 0 ? 3 / 8 : 1 / context.meter.beatUnit;
  let bridgedRestInCurrent = false;
  const flush = () => {
    if (current.length >= 2)
      result2.push(current);
    current = [];
    bridgedRestInCurrent = false;
  };
  let pendingRests = [];
  for (const input of inputs) {
    if (input === null || input.effectiveValue >= 1 / 4) {
      flush();
      pendingRests = [];
      continue;
    }
    if (input.kind === "rest") {
      if (current.length > 0 && current[current.length - 1]?.tupletSignature === input.tupletSignature)
        pendingRests.push(input);
      else {
        flush();
        pendingRests = [];
      }
      continue;
    }
    const previous = current[current.length - 1];
    const bridgesRest = pendingRests.length > 0 && previous !== void 0 && explicitlyBridgesPrimaryBeamRests(previous, pendingRests, input);
    if (pendingRests.length > 0 && !bridgesRest)
      flush();
    if (previous !== void 0 && previous.tupletSignature !== input.tupletSignature)
      flush();
    const eventX2 = input.representative.center.x;
    const previousX = previous?.representative.center.x ?? eventX2;
    const crossesRest = !bridgesRest && !bridgedRestInCurrent && previous !== void 0 && restRanges.some((range) => range.left < eventX2 && range.right > previousX);
    const crossesBeat = previous !== void 0 && Math.floor((previous.onset + 1e-9) / beatDuration) !== Math.floor((input.onset + 1e-9) / beatDuration);
    const explicitlyContinuesAcrossBeat = bridgesRest || previous !== void 0 && explicitlyContinuesPrimaryBeam(previous, input);
    const changesDirection = previous !== void 0 && previous.stem.direction !== input.stem.direction;
    const tooFar = previous !== void 0 && Math.abs(eventX2 - previousX) > context.staffSpace * 4;
    if (crossesRest || crossesBeat && !explicitlyContinuesAcrossBeat || changesDirection || tooFar)
      flush();
    current.push(input);
    if (bridgesRest)
      bridgedRestInCurrent = true;
    pendingRests = [];
  }
  flush();
  return result2;
}
function explicitlyContinuesPrimaryBeam(previous, current) {
  const previousMarkers = previous.event.kind === "unpitched" ? [] : previous.event.beamMarkers ?? [];
  const currentMarkers = current.event.kind === "unpitched" ? [] : current.event.beamMarkers ?? [];
  return previousMarkers.some((marker) => marker.number === 1 && (marker.value === "begin" || marker.value === "continue") && currentMarkers.some((candidate) => candidate.number === 1 && (candidate.value === "continue" || candidate.value === "end")));
}
function explicitlyBridgesPrimaryBeamRests(previous, rests, current) {
  const previousMarkers = previous.event.kind === "unpitched" ? [] : previous.event.beamMarkers ?? [];
  return rests.length > 0 && rests.every((rest) => rest.tupletSignature === previous.tupletSignature && rest.tupletSignature === current.tupletSignature) && previousMarkers.some((marker) => marker.number === 1 && (marker.value === "begin" || marker.value === "continue")) && rests.every((rest) => rest.event.beamMarkers?.some((marker) => marker.number === 1 && marker.value === "continue") === true) && current.event.kind !== "unpitched" && current.event.beamMarkers?.some((marker) => marker.number === 1 && (marker.value === "continue" || marker.value === "end")) === true;
}
function collectScoreSpans(sourceMeasures, geometries, staffSpace, diagnostics) {
  const spans = /* @__PURE__ */ new Map();
  const ensure = (index) => {
    let bucket = spans.get(index);
    if (bucket === void 0) {
      bucket = { ties: [], slurs: [] };
      spans.set(index, bucket);
    }
    return bucket;
  };
  const recordsByVoice = /* @__PURE__ */ new Map();
  for (const [measureIndex, measure] of sourceMeasures.entries()) {
    const geometry = geometries[measureIndex];
    for (const voice of measure.voices) {
      const voiceGeometry = geometry?.voices.find((item) => item.voiceId === voice.id);
      if (voiceGeometry === void 0)
        continue;
      const records = recordsByVoice.get(voice.id) ?? [];
      for (const event of voice.events) {
        records.push({
          measureIndex,
          voiceId: voice.id,
          event,
          heads: voiceGeometry.noteheads.filter((head) => head.eventId === event.id)
        });
      }
      recordsByVoice.set(voice.id, records);
    }
  }
  for (const records of recordsByVoice.values()) {
    const matchedTieStarts = /* @__PURE__ */ new Set();
    const matchedTieStops = /* @__PURE__ */ new Set();
    const matchedSlurStarts = /* @__PURE__ */ new Set();
    const matchedSlurStops = /* @__PURE__ */ new Set();
    for (let index = 0; index < records.length - 1; index += 1) {
      const from = records[index];
      const to = records[index + 1];
      if (from === void 0 || to === void 0 || !adjacentEvents(from, to))
        continue;
      if (!isPitchedEvent2(from.event) || !isPitchedEvent2(to.event))
        continue;
      const fromEvent = from.event;
      const toEvent = to.event;
      for (const fromHead of from.heads) {
        if (!eventTieFlag(fromEvent, fromHead.pitchIndex, "tieStart"))
          continue;
        const target = to.heads.find((head) => !matchedTieStops.has(spanToneKey(to, head.pitchIndex)) && samePitch2(fromHead.pitch, head.pitch) && eventTieFlag(toEvent, head.pitchIndex, "tieStop"));
        if (target === void 0)
          continue;
        matchedTieStarts.add(spanToneKey(from, fromHead.pitchIndex));
        matchedTieStops.add(spanToneKey(to, target.pitchIndex));
        const sourceId = tieSourceId(from, fromHead, to, target);
        ensure(from.measureIndex).ties.push(tieBetween(fromHead, target, sourceId, staffSpace));
      }
      if (eventSlurFlag(fromEvent, "slurStart") && eventSlurFlag(toEvent, "slurStop")) {
        const fromHead = from.heads[0];
        const toHead = to.heads[0];
        if (fromHead !== void 0 && toHead !== void 0) {
          const keyFrom = spanEventKey(from);
          const keyTo = spanEventKey(to);
          matchedSlurStarts.add(keyFrom);
          matchedSlurStops.add(keyTo);
          ensure(from.measureIndex).slurs.push(slurBetween(fromHead, toHead, `${from.event.id}-slur-${to.event.id}`, staffSpace));
        }
      }
    }
    for (const record of records) {
      if (isPitchedEvent2(record.event)) {
        for (const head of record.heads) {
          if (eventTieFlag(record.event, head.pitchIndex, "tieStart") && !matchedTieStarts.has(spanToneKey(record, head.pitchIndex))) {
            diagnostics.push({
              severity: "warning",
              code: "GEOMETRY_UNMATCHED_TIE",
              message: `Tie start on event ${record.event.id} pitch ${head.pitchIndex} has no adjacent matching stop`
            });
          }
          if (eventTieFlag(record.event, head.pitchIndex, "tieStop") && !matchedTieStops.has(spanToneKey(record, head.pitchIndex))) {
            diagnostics.push({
              severity: "warning",
              code: "GEOMETRY_UNMATCHED_TIE_STOP",
              message: `Tie stop on event ${record.event.id} pitch ${head.pitchIndex} has no adjacent matching start`
            });
          }
        }
      }
      if (eventSlurFlag(record.event, "slurStart") && !matchedSlurStarts.has(spanEventKey(record))) {
        diagnostics.push({ severity: "warning", code: "GEOMETRY_UNMATCHED_SLUR", message: `Slur start on event ${record.event.id} has no adjacent stop` });
      }
      if (eventSlurFlag(record.event, "slurStop") && !matchedSlurStops.has(spanEventKey(record))) {
        diagnostics.push({ severity: "warning", code: "GEOMETRY_UNMATCHED_SLUR_STOP", message: `Slur stop on event ${record.event.id} has no adjacent start` });
      }
    }
  }
  return spans;
}
function adjacentEvents(from, to) {
  return to.measureIndex === from.measureIndex || to.measureIndex === from.measureIndex + 1;
}
function isPitchedEvent2(event) {
  return event.kind === "note" || event.kind === "chord";
}
function eventTieFlag(event, pitchIndex, kind) {
  if (event.kind === "note")
    return pitchIndex === 0 && event[kind] === true;
  return event.pitchTies?.[pitchIndex]?.[kind] === true;
}
function eventSlurFlag(event, kind) {
  return (event.kind === "note" || event.kind === "chord") && event[kind] === true;
}
function samePitch2(left, right) {
  return left.step === right.step && left.alter === right.alter && left.octave === right.octave;
}
function spanToneKey(record, pitchIndex) {
  return `${spanEventKey(record)}:${pitchIndex}`;
}
function spanEventKey(record) {
  return `${record.measureIndex}:${record.voiceId}:${record.event.id}`;
}
function tieSourceId(fromRecord, from, toRecord, to) {
  if (fromRecord.event.kind === "note" && toRecord.event.kind === "note") {
    return `${fromRecord.event.id}-tie-${toRecord.event.id}`;
  }
  return `${fromRecord.event.id}-pitch-${from.pitchIndex}-tie-${toRecord.event.id}-pitch-${to.pitchIndex}`;
}
function addCrossMeasureContinuationMarks(sourceMeasures, geometries, staffSpace, diagnostics) {
  const resolved = geometries.map((measure) => ({ ...measure, marks: [...measure.marks] }));
  const anchors = [];
  for (const [measureIndex, measure] of sourceMeasures.entries()) {
    const geometry = geometries[measureIndex];
    if (geometry === void 0)
      continue;
    const anchorByEvent = new Map(geometry.voices.flatMap((voice) => voice.anchors.map((anchor) => [anchor.eventId, anchor])));
    for (const voice of measure.voices)
      for (const event of voice.events) {
        if (event.kind !== "note" && event.kind !== "chord")
          continue;
        const anchor = anchorByEvent.get(event.id);
        if (anchor === void 0)
          continue;
        for (const lyric of event.lyricSyllables ?? [])
          anchors.push({ measureIndex, eventId: event.id, ...lyric, anchor });
      }
  }
  const contextFor = (index) => {
    const measure = sourceMeasures[index];
    const geometry = geometries[index];
    if (measure === void 0 || geometry === void 0)
      return void 0;
    return { originX: geometry.staff.bounds.x, originY: geometry.staff.lineY[4] ?? geometry.staff.top, width: geometry.staff.bounds.width, staffSpace, clef: measure.clef, meter: measure.meter };
  };
  const innerLeft = (geometry) => geometry.staff.bounds.x + staffSpace * 2;
  const innerRight = (geometry) => geometry.staff.bounds.x + geometry.staff.bounds.width - staffSpace * 2;
  for (const entry of anchors) {
    const needsExtender = entry.extend === "start" || entry.extend === "continue";
    const needsHyphen = entry.syllabic === "begin" || entry.syllabic === "middle";
    if (!needsExtender && !needsHyphen)
      continue;
    const localNext = anchors.some((candidate) => candidate.measureIndex === entry.measureIndex && candidate.verse === entry.verse && candidate.anchor.x > entry.anchor.x + staffSpace * 0.25);
    if (localNext)
      continue;
    const target = anchors.filter((candidate) => candidate.verse === entry.verse && candidate.measureIndex > entry.measureIndex).sort((left, right) => left.measureIndex - right.measureIndex || left.anchor.x - right.anchor.x || left.eventId.localeCompare(right.eventId))[0];
    if (target === void 0 || target.measureIndex - entry.measureIndex > 8) {
      if (needsExtender)
        diagnostics.push({ severity: "warning", code: "GEOMETRY_LYRIC_EXTENDER_UNRESOLVED", message: `Lyric extender for event ${entry.eventId}, verse ${entry.verse} has no bounded cross-measure target` });
      continue;
    }
    const current = resolved[entry.measureIndex];
    const context = contextFor(entry.measureIndex);
    if (needsHyphen && current !== void 0 && context !== void 0) {
      const markIndex = current.marks.findIndex((mark) => mark.kind === "lyric" && mark.eventId === entry.eventId && mark.verse === entry.verse);
      if (markIndex >= 0) {
        const lyric = lyricMark(`${entry.eventId}-lyric-cross-measure-${entry.verse}`, `${entry.text}${entry.extend === "start" || entry.extend === "continue" ? " \u203E" : ""}`, entry.anchor.x, context, entry.verse, 0);
        const hyphen = { ...lyricMark(`${entry.eventId}-lyric-cross-measure-hyphen-${entry.verse}`, "-", innerRight(current) - staffSpace * 1.2, context, entry.verse, 0), kind: "lyric-hyphen", eventId: entry.eventId };
        const marks = [...current.marks];
        marks[markIndex] = { ...lyric, eventId: entry.eventId };
        marks.push(hyphen);
        resolved[entry.measureIndex] = { ...current, marks, bounds: unionBounds([current.bounds, ...marks.map((mark) => mark.bounds)]) };
      }
    }
    if (needsExtender)
      for (let index = entry.measureIndex; index <= target.measureIndex; index += 1) {
        const measure = resolved[index];
        const measureContext = contextFor(index);
        if (measure === void 0 || measureContext === void 0)
          continue;
        const fromX = index === entry.measureIndex ? entry.anchor.x + staffSpace : innerLeft(measure);
        const toX = index === target.measureIndex ? target.anchor.x - staffSpace * 1.5 : innerRight(measure);
        const segment = lyricExtenderMark(`${entry.eventId}-lyric-${entry.verse}-cross-segment-${index - entry.measureIndex + 1}`, fromX, toX, measureContext, entry.verse, 0);
        if (segment === void 0)
          continue;
        const mark = { ...segment, eventId: entry.eventId };
        resolved[index] = { ...measure, marks: [...measure.marks, mark], bounds: unionBounds([measure.bounds, mark.bounds]) };
      }
  }
  for (const [endIndex, measure] of sourceMeasures.entries())
    for (const hairpin of (measure.hairpins ?? []).filter((candidate) => candidate.startMeasureId !== void 0)) {
      const startIndex = sourceMeasures.findIndex((candidate) => candidate.id === hairpin.startMeasureId || candidate.id.startsWith(`${hairpin.startMeasureId}-staff-`));
      if (startIndex < 0 || startIndex >= endIndex) {
        diagnostics.push({ severity: "warning", code: "GEOMETRY_HAIRPIN_CONTINUATION_UNRESOLVED", message: `Hairpin ${hairpin.id} has no valid bounded start measure` });
        continue;
      }
      const positionX = (index, position) => {
        const context = contextFor(index);
        const duration2 = context.meter.beats / context.meter.beatUnit;
        return context.originX + staffSpace * 2 + Math.max(0, Math.min(1, timingPositionValue(position) / duration2)) * (context.width - staffSpace * 4);
      };
      for (let index = startIndex; index <= endIndex; index += 1) {
        const targetMeasure = resolved[index];
        const context = contextFor(index);
        if (targetMeasure === void 0 || context === void 0)
          continue;
        const fromX = index === startIndex ? positionX(startIndex, hairpin.startPosition) : innerLeft(targetMeasure);
        const toX = index === endIndex ? positionX(endIndex, hairpin.endPosition) : innerRight(targetMeasure);
        if (toX <= fromX)
          continue;
        const segment = hairpinMark({ ...hairpin, id: `${hairpin.id}-segment-${index - startIndex + 1}` }, fromX, toX, context);
        resolved[index] = { ...targetMeasure, marks: [...targetMeasure.marks, segment], bounds: unionBounds([targetMeasure.bounds, segment.bounds]) };
      }
    }
  return resolved;
}
function collectMarks(measure, voices, context, diagnostics) {
  const anchorByEvent = new Map(voices.flatMap((voice) => voice.anchors.map((anchor) => [anchor.eventId, anchor])));
  const firstX = voices[0]?.anchors[0]?.x ?? context.originX + context.staffSpace * 2;
  const verses = [...new Set(measure.voices.flatMap((voice) => voice.events.flatMap((event) => event.kind === "note" || event.kind === "chord" ? (event.lyricSyllables ?? []).map((lyric) => lyric.verse) : [])))].sort((left, right) => left.localeCompare(right, void 0, { numeric: true }));
  const lyricLaneContext = verses.length === 0 ? context : { ...context, originY: context.originY + context.staffSpace * (3 + verses.length * 1.2) };
  const lyricAnchors = [];
  const lyricEntries = [];
  for (const voice of measure.voices)
    for (const event of voice.events) {
      if (event.kind !== "note" && event.kind !== "chord")
        continue;
      const x = anchorByEvent.get(event.id)?.x ?? firstX;
      for (const lyric of event.lyricSyllables ?? [])
        lyricAnchors.push({ verse: lyric.verse, x });
    }
  lyricAnchors.sort((left, right) => left.x - right.x || left.verse.localeCompare(right.verse, void 0, { numeric: true }));
  const marks = (measure.directions ?? []).map((direction, index) => directionMark(direction, firstX + (direction.kind === "navigation" ? index * context.staffSpace * 3.5 : 0), direction.placement === "below" ? lyricLaneContext : context));
  const measureDuration = Math.max(1e-9, context.meter.beats / context.meter.beatUnit);
  const xForPosition = (position) => {
    const ratio = Math.max(0, Math.min(1, timingPositionValue(position) / measureDuration));
    return context.originX + context.staffSpace * 2 + ratio * (context.width - context.staffSpace * 4);
  };
  for (const hairpin of (measure.hairpins ?? []).filter((candidate) => candidate.startMeasureId === void 0)) {
    const hairpinContext = hairpin.placement === "above" ? context : lyricLaneContext;
    marks.push(hairpinMark(hairpin, xForPosition(hairpin.startPosition), xForPosition(hairpin.endPosition), hairpinContext));
  }
  for (const symbol of measure.chordSymbols ?? []) {
    const onset = symbol.onsetPosition.numerator / symbol.onsetPosition.denominator;
    const measureDuration2 = context.meter.beats / context.meter.beatUnit;
    const x = context.originX + context.staffSpace * 2 + Math.max(0, Math.min(1, onset / measureDuration2)) * (context.width - context.staffSpace * 4);
    const value = chordSymbolText(symbol);
    marks.push({ ...textMark(symbol.id, value, x, context, false), kind: "chord-symbol" });
  }
  for (const voice of measure.voices) {
    for (const event of voice.events) {
      if (event.kind !== "note" && event.kind !== "chord" && event.kind !== "unpitched")
        continue;
      const anchorX = anchorByEvent.get(event.id)?.x ?? firstX;
      if (event.kind !== "unpitched" && (event.lyricSyllables?.length ?? 0) > 0) {
        for (const [index, lyric] of (event.lyricSyllables ?? []).entries()) {
          const elision = lyric.elision ?? "";
          const extender = lyric.extend === "start" || lyric.extend === "continue" ? " \u203E" : "";
          const verseIndex = Math.max(0, verses.indexOf(lyric.verse));
          const mark = lyricMark(`${event.id}-lyric-${lyric.verse}-${index + 1}`, `${lyric.text}${elision}${extender}`, anchorX, context, lyric.verse, verseIndex);
          const markIndex = marks.length;
          marks.push({ ...mark, eventId: event.id });
          lyricEntries.push({ eventId: event.id, lyric, anchorX, verseIndex, markIndex });
          if (lyric.extend === "start" || lyric.extend === "continue") {
            const next = lyricAnchors.find((candidate) => candidate.verse === lyric.verse && candidate.x > anchorX + context.staffSpace * 0.25);
            const extenderMark = next === void 0 ? void 0 : lyricExtenderMark(`${event.id}-lyric-${lyric.verse}-extender-${index + 1}`, anchorX + context.staffSpace, next.x - context.staffSpace * 1.5, context, lyric.verse, Math.max(0, verses.indexOf(lyric.verse)));
            if (extenderMark !== void 0)
              marks.push({ ...extenderMark, eventId: event.id });
          }
        }
      } else if (event.kind !== "unpitched") {
        for (const [index, lyric] of (event.lyrics ?? []).entries()) {
          const mark = lyricMark(`${event.id}-lyric-${index + 1}`, lyric, anchorX, context);
          marks.push({ ...mark, eventId: event.id });
        }
      }
      if (event.kind !== "unpitched" && event.text !== void 0 && event.text.length > 0) {
        const mark = textMark(`${event.id}-text`, event.text, anchorX, context, false);
        marks.push({ ...mark, eventId: event.id });
      }
      for (const [index, articulation] of (event.articulations ?? []).entries()) {
        marks.push(articulationMark(`${event.id}-articulation-${index + 1}`, event.id, articulation, anchorX, index, context, event.articulationPlacement ?? "above"));
      }
      if (event.kind !== "unpitched")
        for (const [index, technique] of (event.stringTechniques ?? []).entries()) {
          marks.push(stringTechniqueMark(`${event.id}-technique-${index + 1}`, event.id, technique, anchorX, (event.articulations?.length ?? 0) + index, context));
        }
    }
  }
  for (const entry of lyricEntries) {
    const { lyric } = entry;
    if (lyric.syllabic !== "begin" && lyric.syllabic !== "middle")
      continue;
    const currentMark = marks[entry.markIndex];
    if (currentMark === void 0)
      continue;
    const next = lyricEntries.filter((candidate) => candidate.lyric.verse === lyric.verse && candidate.anchorX > entry.anchorX + context.staffSpace * 0.25).sort((left, right) => left.anchorX - right.anchorX || left.eventId.localeCompare(right.eventId))[0];
    const elision = lyric.elision ?? "";
    const extender = lyric.extend === "start" || lyric.extend === "continue" ? " \u203E" : "";
    if (next === void 0) {
      const fallback = lyricMark(currentMark.sourceId, `${lyric.text}-${elision}${extender}`, entry.anchorX, context, lyric.verse, entry.verseIndex);
      marks[entry.markIndex] = { ...fallback, eventId: entry.eventId };
      continue;
    }
    const nextMark = marks[next.markIndex];
    if (nextMark === void 0)
      continue;
    const gapStart = currentMark.bounds.x + currentMark.bounds.width;
    const gapEnd = nextMark.bounds.x;
    const minimumGap = context.staffSpace * 1.5;
    if (gapEnd - gapStart < minimumGap) {
      diagnostics.push({
        severity: "warning",
        code: "GEOMETRY_LYRIC_HYPHEN_UNRESOLVED",
        message: `Lyric hyphen for event ${entry.eventId}, verse ${lyric.verse} has insufficient same-measure space; separator omitted`
      });
      continue;
    }
    const hyphen = lyricMark(`${currentMark.sourceId}-hyphen`, "-", (gapStart + gapEnd) / 2, context, lyric.verse, entry.verseIndex);
    const placedHyphen = { ...hyphen, kind: "lyric-hyphen", eventId: entry.eventId };
    const overlapsLyricGeometry = marks.some((other, index) => {
      if (index === entry.markIndex || index === next.markIndex || other.kind !== "lyric" && other.kind !== "lyric-hyphen" || other.verse !== lyric.verse)
        return false;
      return placedHyphen.bounds.x < other.bounds.x + other.bounds.width && placedHyphen.bounds.x + placedHyphen.bounds.width > other.bounds.x && placedHyphen.bounds.y < other.bounds.y + other.bounds.height && placedHyphen.bounds.y + placedHyphen.bounds.height > other.bounds.y;
    });
    if (overlapsLyricGeometry) {
      diagnostics.push({
        severity: "warning",
        code: "GEOMETRY_LYRIC_HYPHEN_UNRESOLVED",
        message: `Lyric hyphen for event ${entry.eventId}, verse ${lyric.verse} collides with same-verse lyric geometry; separator omitted`
      });
      continue;
    }
    marks.push(placedHyphen);
  }
  return marks;
}
function chordSymbolText(symbol) {
  return chordSymbolLabel(symbol);
}
function resolveCollisionAwareMarks(voices, marks, context, diagnostics) {
  const padding = context.staffSpace * 0.08;
  const fixedGeometry = voices.flatMap((voice) => [
    ...voice.noteheads,
    ...voice.stems,
    ...voice.rests,
    ...voice.accidentals,
    ...voice.dots,
    ...voice.flags,
    ...voice.beams
  ]).map(({ bounds }) => bounds);
  const isTarget = (mark) => mark.kind === "articulation" || mark.kind === "technique" || mark.kind === "chord-symbol" || mark.kind === "hairpin";
  const occupied = [...fixedGeometry, ...marks.filter((mark) => !isTarget(mark)).map((mark) => mark.bounds)];
  const targets = marks.map((mark, index) => ({ mark, index })).filter(({ mark }) => isTarget(mark)).sort((left, right) => left.mark.anchor.x - right.mark.anchor.x || (left.mark.sourceId < right.mark.sourceId ? -1 : left.mark.sourceId > right.mark.sourceId ? 1 : 0));
  const resolved = [...marks];
  const laneLimit = 12;
  for (const { mark: original, index } of targets) {
    let mark = original;
    if (mark.kind === "chord-symbol") {
      const minimumCenter = context.originX + padding + mark.bounds.width / 2;
      const maximumCenter = context.originX + context.width - padding - mark.bounds.width / 2;
      if (minimumCenter > maximumCenter) {
        diagnostics.push({ severity: "warning", code: "GEOMETRY_CHORD_SYMBOL_OVERFLOW", message: `Chord symbol ${mark.sourceId} is wider than its measure` });
        resolved[index] = mark;
        occupied.push(mark.bounds);
        continue;
      }
      const centerX = Math.max(minimumCenter, Math.min(maximumCenter, mark.anchor.x));
      mark = shiftMark(mark, centerX - mark.anchor.x, 0);
    }
    const step = Math.max(mark.bounds.height + padding * 2, context.staffSpace * (mark.kind === "chord-symbol" ? 1.2 : 0.75));
    const offsets = mark.kind === "chord-symbol" ? Array.from({ length: laneLimit + 1 }, (_, lane) => -lane * step) : articulationLaneOffsets(mark.placement ?? "above", step, laneLimit);
    let placed;
    for (const offset of offsets) {
      const candidate = shiftMark(mark, 0, offset);
      if (!occupied.some((bounds) => rectanglesOverlap(expandRect(candidate.bounds, padding), bounds))) {
        placed = candidate;
        occupied.push(candidate.bounds);
        break;
      }
    }
    if (placed === void 0) {
      const code = mark.kind === "articulation" ? "GEOMETRY_ARTICULATION_PLACEMENT_UNRESOLVED" : mark.kind === "technique" ? "GEOMETRY_STRING_TECHNIQUE_PLACEMENT_UNRESOLVED" : mark.kind === "hairpin" ? "GEOMETRY_HAIRPIN_PLACEMENT_UNRESOLVED" : "GEOMETRY_CHORD_SYMBOL_PLACEMENT_UNRESOLVED";
      diagnostics.push({ severity: "warning", code, message: `${mark.kind} ${mark.sourceId} could not be placed without overlap within ${laneLimit} deterministic lanes` });
      placed = mark;
      occupied.push(mark.bounds);
    }
    resolved[index] = placed;
  }
  return resolved;
}
function articulationLaneOffsets(placement, step, laneLimit) {
  return Array.from({ length: laneLimit + 1 }, (_, lane) => (placement === "above" ? -1 : 1) * lane * step);
}
function shiftMark(mark, x, y) {
  return {
    ...mark,
    anchor: { x: mark.anchor.x + x, y: mark.anchor.y + y },
    bounds: { ...mark.bounds, x: mark.bounds.x + x, y: mark.bounds.y + y }
  };
}
function detectCollisions(voices, marks, diagnostics) {
  const items = voices.flatMap((voice) => [
    ...voice.noteheads.map((item) => ({ sourceId: item.grace ? item.sourceId : item.eventId, eventId: item.eventId, bounds: item.bounds, ...item.grace ? { grace: true } : {} })),
    ...voice.rests.map((item) => ({ sourceId: item.eventId, eventId: item.eventId, bounds: item.bounds })),
    ...voice.accidentals.map((item) => ({ sourceId: `${item.eventId}-accidental-${item.pitchIndex}`, eventId: item.eventId, bounds: item.bounds }))
  ]);
  items.push(...marks.map((mark) => ({ sourceId: mark.sourceId, ...mark.eventId !== void 0 ? { eventId: mark.eventId } : {}, bounds: mark.bounds })));
  const xCandidates = projectionOverlapPairs(items, "x");
  const yCandidates = projectionOverlapPairs(items, "y");
  const axis = xCandidates <= yCandidates ? "x" : "y";
  const start = (item) => axis === "x" ? item.bounds.x : item.bounds.y;
  const end = (item) => axis === "x" ? item.bounds.x + item.bounds.width : item.bounds.y + item.bounds.height;
  const candidates = items.map((item, index) => ({ item, index })).sort((left, right) => start(left.item) - start(right.item) || end(left.item) - end(right.item) || left.index - right.index);
  const emitted = /* @__PURE__ */ new Set();
  let collisionCount = 0;
  for (let leftIndex = 0; leftIndex < candidates.length; leftIndex += 1) {
    const left = candidates[leftIndex]?.item;
    if (left === void 0)
      continue;
    for (let rightIndex = leftIndex + 1; rightIndex < candidates.length; rightIndex += 1) {
      const right = candidates[rightIndex]?.item;
      if (right === void 0 || start(right) >= end(left))
        break;
      if (left.sourceId === right.sourceId || left.eventId !== void 0 && left.eventId === right.eventId)
        continue;
      if (!rectanglesOverlap(left.bounds, right.bounds))
        continue;
      const pair = [left.sourceId, right.sourceId].sort().join("|");
      if (emitted.has(pair))
        continue;
      emitted.add(pair);
      diagnostics.push({
        severity: "warning",
        code: left.grace === true || right.grace === true ? "GEOMETRY_GRACE_COLLISION" : "GEOMETRY_COLLISION",
        message: `Geometry for ${left.sourceId} and ${right.sourceId} overlaps`
      });
      collisionCount += 1;
      if (collisionCount >= MAX_COLLISION_DIAGNOSTICS_PER_MEASURE) {
        diagnostics.push({ severity: "warning", code: "GEOMETRY_COLLISIONS_TRUNCATED", message: `Additional geometry collisions were omitted after ${MAX_COLLISION_DIAGNOSTICS_PER_MEASURE} warnings in one measure` });
        return;
      }
    }
  }
}
function projectionOverlapPairs(items, axis) {
  const edges = items.flatMap(({ bounds }) => {
    const start = axis === "x" ? bounds.x : bounds.y;
    const end = axis === "x" ? bounds.x + bounds.width : bounds.y + bounds.height;
    return [{ position: start, isStart: true }, { position: end, isStart: false }];
  }).sort((left, right) => left.position - right.position || Number(left.isStart) - Number(right.isStart));
  let active = 0;
  let pairs = 0;
  for (const edge of edges) {
    if (edge.isStart) {
      pairs += active;
      active += 1;
    } else
      active -= 1;
  }
  return pairs;
}
function createBoundedGeometryDiagnostics() {
  const diagnostics = [];
  let truncated = false;
  Object.defineProperty(diagnostics, "push", {
    configurable: false,
    enumerable: false,
    writable: false,
    value: (...items) => {
      for (const item of items) {
        if (diagnostics.length < MAX_GEOMETRY_DIAGNOSTICS - 1)
          Array.prototype.push.call(diagnostics, item);
        else if (!truncated) {
          truncated = true;
          Array.prototype.push.call(diagnostics, { severity: "warning", code: "GEOMETRY_DIAGNOSTICS_TRUNCATED", message: `Additional geometry diagnostics were omitted after ${MAX_GEOMETRY_DIAGNOSTICS - 1} entries` });
          break;
        }
      }
      return diagnostics.length;
    }
  });
  return diagnostics;
}
function rectanglesOverlap(left, right) {
  return left.x < right.x + right.width && left.x + left.width > right.x && left.y < right.y + right.height && left.y + left.height > right.y;
}
function expandRect(bounds, padding) {
  return { x: bounds.x - padding, y: bounds.y - padding, width: bounds.width + padding * 2, height: bounds.height + padding * 2 };
}
function unionBounds(bounds) {
  if (bounds.length === 0)
    return { x: 0, y: 0, width: 0, height: 0 };
  const minX = Math.min(...bounds.map((item) => item.x));
  const minY = Math.min(...bounds.map((item) => item.y));
  const maxX = Math.max(...bounds.map((item) => item.x + item.width));
  const maxY = Math.max(...bounds.map((item) => item.y + item.height));
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

// dist/commands/commands.js
function applyCommand(document, command) {
  switch (command.type) {
    case "insert-event":
      return insertEvent(document, command);
    case "delete-event":
      return deleteEvent(document, command);
    case "replace-event":
      return replaceEvent(document, command);
    case "set-event-pitch":
      return setEventPitch(document, command);
    case "set-chord-pitch":
      return setChordPitch(document, command);
    case "set-event-duration":
      return setEventDuration(document, command);
    case "move-event":
      return moveEvent(document, command);
    case "update-measure":
      return updateMeasure(document, command);
    case "rename-staff":
      return renameStaff(document, command);
    case "label-voice":
      return labelVoice(document, command);
    case "add-part":
      return addPart(document, command);
    case "remove-part":
      return removePart(document, command);
    case "add-staff":
      return addStaff(document, command);
    case "remove-staff":
      return removeStaff(document, command);
    case "add-measure":
      return addMeasure(document, command);
    case "remove-measure":
      return removeMeasure(document, command);
    case "add-voice":
      return addVoice(document, command);
    case "remove-voice":
      return removeVoice(document, command);
    case "add-direction":
      return addDirection(document, command);
    case "update-direction":
      return updateDirection(document, command);
    case "remove-direction":
      return removeDirection(document, command);
  }
}
function insertEvent(document, command) {
  const target = findVoice(document, command.partId, command.staffId, command.measureId, command.voiceId);
  if (target === null)
    return failure(document, "COMMAND_TARGET_NOT_FOUND", "Insert target voice was not found");
  if (findEvent(document, command.event.id) !== null)
    return failure(document, "COMMAND_ID_CONFLICT", `Event id already exists: ${command.event.id}`);
  const index = command.index ?? target.voice.events.length;
  if (!Number.isInteger(index) || index < 0 || index > target.voice.events.length)
    return failure(document, "COMMAND_INVALID_INDEX", `Insert index is outside voice ${command.voiceId}`);
  const events = [...target.voice.events];
  events.splice(index, 0, command.event);
  return commitIfValid(document, replaceVoice(document, target, { ...target.voice, events }));
}
function deleteEvent(document, command) {
  const target = findEvent(document, command.eventId);
  if (target === null)
    return failure(document, "COMMAND_TARGET_NOT_FOUND", `Event was not found: ${command.eventId}`);
  return commitIfValid(document, replaceVoice(document, target, { ...target.voice, events: target.voice.events.filter((event) => event.id !== command.eventId) }));
}
function replaceEvent(document, command) {
  const target = findEvent(document, command.eventId);
  if (target === null)
    return failure(document, "COMMAND_TARGET_NOT_FOUND", `Event was not found: ${command.eventId}`);
  if (command.event.id !== command.eventId)
    return failure(document, "COMMAND_ID_CONFLICT", "Replacement event must keep the target id");
  return commitIfValid(document, replaceVoice(document, target, { ...target.voice, events: target.voice.events.map((event) => event.id === command.eventId ? command.event : event) }));
}
function setEventPitch(document, command) {
  const target = findEvent(document, command.eventId);
  if (target === null)
    return failure(document, "COMMAND_TARGET_NOT_FOUND", `Event was not found: ${command.eventId}`);
  const event = target.voice.events.find((candidate) => candidate.id === command.eventId);
  if (event?.kind !== "note")
    return failure(document, "COMMAND_EVENT_KIND_MISMATCH", "Pitch can only be changed on a single-note event");
  return commitIfValid(document, replaceVoice(document, target, {
    ...target.voice,
    events: target.voice.events.map((candidate) => candidate.id === command.eventId ? { ...event, pitch: command.pitch } : candidate)
  }));
}
function setChordPitch(document, command) {
  const target = findEvent(document, command.eventId);
  if (target === null)
    return failure(document, "COMMAND_TARGET_NOT_FOUND", `Event was not found: ${command.eventId}`);
  const event = target.voice.events.find((candidate) => candidate.id === command.eventId);
  if (event?.kind !== "chord")
    return failure(document, "COMMAND_EVENT_KIND_MISMATCH", "Chord pitch can only be changed on a chord event");
  if (!Number.isInteger(command.pitchIndex) || command.pitchIndex < 0 || command.pitchIndex >= event.pitches.length) {
    return failure(document, "COMMAND_INVALID_INDEX", `Pitch index is outside chord ${command.eventId}`);
  }
  const pitches = event.pitches.map((pitch, index) => index === command.pitchIndex ? command.pitch : pitch);
  return commitIfValid(document, replaceVoice(document, target, {
    ...target.voice,
    events: target.voice.events.map((candidate) => candidate.id === command.eventId ? { ...event, pitches } : candidate)
  }));
}
function setEventDuration(document, command) {
  const target = findEvent(document, command.eventId);
  if (target === null)
    return failure(document, "COMMAND_TARGET_NOT_FOUND", `Event was not found: ${command.eventId}`);
  return commitIfValid(document, replaceVoice(document, target, {
    ...target.voice,
    events: target.voice.events.map((event) => event.id === command.eventId ? { ...event, duration: command.duration } : event)
  }));
}
function moveEvent(document, command) {
  const source = findEvent(document, command.eventId);
  if (source === null)
    return failure(document, "COMMAND_TARGET_NOT_FOUND", `Event was not found: ${command.eventId}`);
  const destination = findVoice(document, command.partId, command.staffId, command.measureId, command.voiceId);
  if (destination === null)
    return failure(document, "COMMAND_TARGET_NOT_FOUND", "Move destination voice was not found");
  const movedEvent = source.voice.events.find((event) => event.id === command.eventId);
  if (movedEvent === void 0)
    return failure(document, "COMMAND_TARGET_NOT_FOUND", `Event was not found: ${command.eventId}`);
  const sourceEvents = source.voice.events.filter((event) => event.id !== command.eventId);
  const withoutEvent = replaceVoice(document, source, { ...source.voice, events: sourceEvents });
  const target = findVoice(withoutEvent, command.partId, command.staffId, command.measureId, command.voiceId);
  if (target === null)
    return failure(document, "COMMAND_TARGET_NOT_FOUND", "Move destination voice was not found");
  const index = command.index ?? target.voice.events.length;
  if (!Number.isInteger(index) || index < 0 || index > target.voice.events.length) {
    return failure(document, "COMMAND_INVALID_INDEX", `Move index is outside voice ${command.voiceId}`);
  }
  const events = [...target.voice.events];
  events.splice(index, 0, movedEvent);
  return commitIfValid(document, replaceVoice(withoutEvent, target, { ...target.voice, events }));
}
function updateMeasure(document, command) {
  const target = findMeasure(document, command.measureId);
  if (target === null)
    return failure(document, "COMMAND_TARGET_NOT_FOUND", `Measure was not found: ${command.measureId}`);
  return commitIfValid(document, replaceMeasure(document, target, { ...target.measure, ...command.changes }));
}
function renameStaff(document, command) {
  const target = findStaff(document, command.staffId);
  if (target === null)
    return failure(document, "COMMAND_TARGET_NOT_FOUND", `Staff was not found: ${command.staffId}`);
  if (command.name.trim().length === 0)
    return failure(document, "COMMAND_INVALID_METADATA", "Staff name must not be empty");
  return commitIfValid(document, replaceStaff(document, target, { ...target.staff, name: command.name }));
}
function labelVoice(document, command) {
  const target = findVoiceById(document, command.voiceId);
  if (target === null)
    return failure(document, "COMMAND_TARGET_NOT_FOUND", `Voice was not found: ${command.voiceId}`);
  if (command.label.trim().length === 0)
    return failure(document, "COMMAND_INVALID_METADATA", "Voice label must not be empty");
  return commitIfValid(document, replaceVoice(document, target, { ...target.voice, label: command.label }));
}
function addPart(document, command) {
  if (hasId(document, command.part.id))
    return failure(document, "COMMAND_ID_CONFLICT", `Id already exists: ${command.part.id}`);
  const index = insertionIndex(command.index, document.parts.length);
  if (index === null)
    return failure(document, "COMMAND_INVALID_INDEX", "Part insertion index is out of range");
  const parts = [...document.parts];
  parts.splice(index, 0, command.part);
  return commitIfValid(document, { ...document, parts });
}
function removePart(document, command) {
  const index = document.parts.findIndex((part) => part.id === command.partId);
  if (index < 0)
    return failure(document, "COMMAND_TARGET_NOT_FOUND", `Part was not found: ${command.partId}`);
  if (document.parts.length === 1)
    return failure(document, "COMMAND_MINIMUM_STRUCTURE", "Cannot remove the last part");
  return commitIfValid(document, { ...document, parts: document.parts.filter((part) => part.id !== command.partId) });
}
function addStaff(document, command) {
  const part = document.parts.find((candidate) => candidate.id === command.partId);
  if (part === void 0)
    return failure(document, "COMMAND_TARGET_NOT_FOUND", `Part was not found: ${command.partId}`);
  if (hasId(document, command.staff.id))
    return failure(document, "COMMAND_ID_CONFLICT", `Id already exists: ${command.staff.id}`);
  const index = insertionIndex(command.index, part.staves.length);
  if (index === null)
    return failure(document, "COMMAND_INVALID_INDEX", "Staff insertion index is out of range");
  const staves = [...part.staves];
  staves.splice(index, 0, command.staff);
  return commitIfValid(document, { ...document, parts: document.parts.map((item) => item.id === part.id ? { ...part, staves } : item) });
}
function removeStaff(document, command) {
  const part = document.parts.find((candidate) => candidate.staves.some((staff) => staff.id === command.staffId));
  if (part === void 0)
    return failure(document, "COMMAND_TARGET_NOT_FOUND", `Staff was not found: ${command.staffId}`);
  if (part.staves.length === 1)
    return failure(document, "COMMAND_MINIMUM_STRUCTURE", "Cannot remove the last staff in a part");
  return commitIfValid(document, { ...document, parts: document.parts.map((item) => item.id === part.id ? { ...part, staves: part.staves.filter((staff) => staff.id !== command.staffId) } : item) });
}
function addMeasure(document, command) {
  const target = findStaff(document, command.staffId);
  if (target === null)
    return failure(document, "COMMAND_TARGET_NOT_FOUND", `Staff was not found: ${command.staffId}`);
  if (hasId(document, command.measure.id))
    return failure(document, "COMMAND_ID_CONFLICT", `Id already exists: ${command.measure.id}`);
  const index = insertionIndex(command.index, target.staff.measures.length);
  if (index === null)
    return failure(document, "COMMAND_INVALID_INDEX", "Measure insertion index is out of range");
  const measures = [...target.staff.measures];
  measures.splice(index, 0, command.measure);
  return commitIfValid(document, replaceStaff(document, target, { ...target.staff, measures }));
}
function removeMeasure(document, command) {
  const target = findMeasure(document, command.measureId);
  if (target === null)
    return failure(document, "COMMAND_TARGET_NOT_FOUND", `Measure was not found: ${command.measureId}`);
  if (target.staff.measures.length === 1)
    return failure(document, "COMMAND_MINIMUM_STRUCTURE", "Cannot remove the last measure in a staff");
  return commitIfValid(document, replaceStaff(document, target, { ...target.staff, measures: target.staff.measures.filter((measure) => measure.id !== command.measureId) }));
}
function addVoice(document, command) {
  const target = findMeasure(document, command.measureId);
  if (target === null)
    return failure(document, "COMMAND_TARGET_NOT_FOUND", `Measure was not found: ${command.measureId}`);
  if (hasId(document, command.voice.id))
    return failure(document, "COMMAND_ID_CONFLICT", `Id already exists: ${command.voice.id}`);
  const index = insertionIndex(command.index, target.measure.voices.length);
  if (index === null)
    return failure(document, "COMMAND_INVALID_INDEX", "Voice insertion index is out of range");
  const voices = [...target.measure.voices];
  voices.splice(index, 0, command.voice);
  return commitIfValid(document, replaceMeasure(document, target, { ...target.measure, voices }));
}
function removeVoice(document, command) {
  const target = findVoiceById(document, command.voiceId);
  if (target === null)
    return failure(document, "COMMAND_TARGET_NOT_FOUND", `Voice was not found: ${command.voiceId}`);
  if (target.measure.voices.length === 1)
    return failure(document, "COMMAND_MINIMUM_STRUCTURE", "Cannot remove the last voice in a measure");
  return commitIfValid(document, replaceMeasure(document, target, { ...target.measure, voices: target.measure.voices.filter((voice) => voice.id !== command.voiceId) }));
}
function addDirection(document, command) {
  const target = findMeasure(document, command.measureId);
  if (target === null)
    return failure(document, "COMMAND_TARGET_NOT_FOUND", `Measure was not found: ${command.measureId}`);
  if (hasId(document, command.direction.id))
    return failure(document, "COMMAND_ID_CONFLICT", `Id already exists: ${command.direction.id}`);
  const directions = [...target.measure.directions ?? []];
  const index = insertionIndex(command.index, directions.length);
  if (index === null)
    return failure(document, "COMMAND_INVALID_INDEX", "Direction insertion index is out of range");
  directions.splice(index, 0, command.direction);
  return commitIfValid(document, replaceMeasure(document, target, { ...target.measure, directions }));
}
function updateDirection(document, command) {
  const target = findDirection(document, command.directionId);
  if (target === null)
    return failure(document, "COMMAND_TARGET_NOT_FOUND", `Direction was not found: ${command.directionId}`);
  if (command.changes.value !== void 0 && command.changes.value.trim().length === 0)
    return failure(document, "COMMAND_INVALID_METADATA", "Direction value must not be empty");
  const directions = (target.measure.directions ?? []).map((direction) => direction.id === command.directionId ? { ...direction, ...command.changes } : direction);
  return commitIfValid(document, replaceMeasure(document, target, { ...target.measure, directions }));
}
function removeDirection(document, command) {
  const target = findDirection(document, command.directionId);
  if (target === null)
    return failure(document, "COMMAND_TARGET_NOT_FOUND", `Direction was not found: ${command.directionId}`);
  return commitIfValid(document, replaceMeasure(document, target, { ...target.measure, directions: (target.measure.directions ?? []).filter((direction) => direction.id !== command.directionId) }));
}
function findDirection(document, directionId) {
  for (const part of document.parts)
    for (const staff of part.staves)
      for (const measure of staff.measures) {
        if (measure.directions?.some((direction) => direction.id === directionId))
          return { part, staff, measure, voice: measure.voices[0] };
      }
  return null;
}
function insertionIndex(requested, length) {
  const index = requested ?? length;
  return Number.isInteger(index) && index >= 0 && index <= length ? index : null;
}
function hasId(document, id) {
  return document.parts.some((part) => part.id === id || part.staves.some((staff) => staff.id === id || staff.measures.some((measure) => measure.id === id || (measure.directions ?? []).some((direction) => direction.id === id) || measure.voices.some((voice) => voice.id === id || voice.events.some((event) => event.id === id)))));
}
function commitIfValid(original, candidate) {
  const diagnostics = validateScore(candidate);
  return diagnostics.some((diagnostic2) => diagnostic2.severity === "error") ? { document: original, applied: false, diagnostics } : { document: candidate, applied: true, diagnostics };
}
function failure(document, code, message) {
  return { document, applied: false, diagnostics: [{ severity: "error", code, message }] };
}
function findVoice(document, partId, staffId, measureId, voiceId) {
  for (const part of document.parts)
    for (const staff of part.staves)
      for (const measure of staff.measures) {
        const voice = part.id === partId && staff.id === staffId && measure.id === measureId ? measure.voices.find((candidate) => candidate.id === voiceId) : void 0;
        if (voice !== void 0)
          return { part, staff, measure, voice };
      }
  return null;
}
function findVoiceById(document, voiceId) {
  for (const part of document.parts)
    for (const staff of part.staves)
      for (const measure of staff.measures) {
        const voice = measure.voices.find((candidate) => candidate.id === voiceId);
        if (voice !== void 0)
          return { part, staff, measure, voice };
      }
  return null;
}
function findEvent(document, eventId) {
  for (const part of document.parts)
    for (const staff of part.staves)
      for (const measure of staff.measures) {
        const voice = measure.voices.find((candidate) => candidate.events.some((event) => event.id === eventId));
        if (voice !== void 0)
          return { part, staff, measure, voice };
      }
  return null;
}
function findMeasure(document, measureId) {
  for (const part of document.parts)
    for (const staff of part.staves)
      for (const measure of staff.measures) {
        if (measure.id === measureId)
          return { part, staff, measure, voice: measure.voices[0] };
      }
  return null;
}
function findStaff(document, staffId) {
  for (const part of document.parts)
    for (const staff of part.staves) {
      if (staff.id === staffId)
        return { part, staff, measure: staff.measures[0], voice: staff.measures[0]?.voices[0] };
    }
  return null;
}
function replaceVoice(document, target, voice) {
  return { ...document, parts: document.parts.map((part) => part.id !== target.part.id ? part : { ...part, staves: part.staves.map((staff) => staff.id !== target.staff.id ? staff : { ...staff, measures: staff.measures.map((measure) => measure.id !== target.measure.id ? measure : { ...measure, voices: measure.voices.map((candidate) => candidate.id === target.voice.id ? voice : candidate) }) }) }) };
}
function replaceMeasure(document, target, measure) {
  return { ...document, parts: document.parts.map((part) => part.id !== target.part.id ? part : { ...part, staves: part.staves.map((staff) => staff.id !== target.staff.id ? staff : { ...staff, measures: staff.measures.map((candidate) => candidate.id === target.measure.id ? measure : candidate) }) }) };
}
function replaceStaff(document, target, staff) {
  return { ...document, parts: document.parts.map((part) => part.id !== target.part.id ? part : { ...part, staves: part.staves.map((candidate) => candidate.id === target.staff.id ? staff : candidate) }) };
}
function serializeCommand(command) {
  const envelope = { format: "m-sharing-notation-command", version: 1, command };
  return JSON.stringify(sortObjectKeys(envelope));
}
function parseCommand(source) {
  let value;
  try {
    value = JSON.parse(source);
  } catch {
    return { command: null, diagnostics: [commandDiagnostic("COMMAND_INVALID_SERIALIZATION", "Serialized command is not valid JSON")] };
  }
  if (!isRecord(value) || value.format !== "m-sharing-notation-command") {
    return { command: null, diagnostics: [commandDiagnostic("COMMAND_INVALID_SERIALIZATION", "Serialized value is not a supported score command")] };
  }
  if (value.version !== 1) {
    return { command: null, diagnostics: [commandDiagnostic("COMMAND_UNSUPPORTED_SERIALIZATION_VERSION", `Unsupported command serialization version: ${String(value.version)}`)] };
  }
  if (!isScoreCommand(value.command)) {
    return { command: null, diagnostics: [commandDiagnostic("COMMAND_INVALID_SERIALIZATION", "Serialized envelope contains an invalid command")] };
  }
  return { command: value.command, diagnostics: [] };
}
function commandDiagnostic(code, message) {
  return { severity: "error", code, message };
}
function isScoreCommand(value) {
  if (!isRecord(value) || typeof value.type !== "string")
    return false;
  switch (value.type) {
    case "insert-event":
      return typeof value.partId === "string" && typeof value.staffId === "string" && typeof value.measureId === "string" && typeof value.voiceId === "string" && isScoreEventShape(value.event) && (value.index === void 0 || Number.isInteger(value.index));
    case "delete-event":
      return typeof value.eventId === "string";
    case "replace-event":
      return typeof value.eventId === "string" && isScoreEventShape(value.event);
    case "set-event-pitch":
      return typeof value.eventId === "string" && isPitchShape(value.pitch);
    case "set-chord-pitch":
      return typeof value.eventId === "string" && Number.isInteger(value.pitchIndex) && isPitchShape(value.pitch);
    case "set-event-duration":
      return typeof value.eventId === "string" && isDurationShape(value.duration);
    case "move-event":
      return typeof value.eventId === "string" && typeof value.partId === "string" && typeof value.staffId === "string" && typeof value.measureId === "string" && typeof value.voiceId === "string" && (value.index === void 0 || Number.isInteger(value.index));
    case "update-measure":
      return typeof value.measureId === "string" && isMeasureChangesShape(value.changes);
    case "rename-staff":
      return typeof value.staffId === "string" && typeof value.name === "string";
    case "label-voice":
      return typeof value.voiceId === "string" && typeof value.label === "string";
    case "add-part":
      return isPartShape(value.part) && (value.index === void 0 || Number.isInteger(value.index));
    case "remove-part":
      return typeof value.partId === "string";
    case "add-staff":
      return typeof value.partId === "string" && isStaffShape(value.staff) && (value.index === void 0 || Number.isInteger(value.index));
    case "remove-staff":
      return typeof value.staffId === "string";
    case "add-measure":
      return typeof value.staffId === "string" && isMeasureShape(value.measure) && (value.index === void 0 || Number.isInteger(value.index));
    case "remove-measure":
      return typeof value.measureId === "string";
    case "add-voice":
      return typeof value.measureId === "string" && isVoiceShape(value.voice) && (value.index === void 0 || Number.isInteger(value.index));
    case "remove-voice":
      return typeof value.voiceId === "string";
    case "add-direction":
      return typeof value.measureId === "string" && isDirectionShape(value.direction) && (value.index === void 0 || Number.isInteger(value.index));
    case "update-direction":
      return typeof value.directionId === "string" && isDirectionChangesShape(value.changes);
    case "remove-direction":
      return typeof value.directionId === "string";
    default:
      return false;
  }
}
function isDirectionShape(value) {
  return isRecord(value) && typeof value.id === "string" && (value.kind === "tempo" || value.kind === "dynamic" || value.kind === "text") && typeof value.value === "string" && (value.placement === void 0 || value.placement === "above" || value.placement === "below");
}
function isDirectionChangesShape(value) {
  if (!isRecord(value) || Object.keys(value).some((key) => !["kind", "value", "placement"].includes(key)))
    return false;
  return (value.kind === void 0 || value.kind === "tempo" || value.kind === "dynamic" || value.kind === "text") && (value.value === void 0 || typeof value.value === "string") && (value.placement === void 0 || value.placement === "above" || value.placement === "below");
}
function isPartShape(value) {
  return isRecord(value) && typeof value.id === "string" && typeof value.name === "string" && Array.isArray(value.staves) && value.staves.every(isStaffShape);
}
function isStaffShape(value) {
  return isRecord(value) && typeof value.id === "string" && typeof value.name === "string" && Array.isArray(value.measures) && value.measures.every(isMeasureShape);
}
function isMeasureShape(value) {
  return isRecord(value) && typeof value.id === "string" && typeof value.number === "number" && isRecord(value.meter) && typeof value.meter.beats === "number" && typeof value.meter.beatUnit === "number" && isRecord(value.clef) && typeof value.clef.sign === "string" && isRecord(value.keySignature) && typeof value.keySignature.fifths === "number" && typeof value.keySignature.mode === "string" && Array.isArray(value.voices) && value.voices.every(isVoiceShape);
}
function isVoiceShape(value) {
  return isRecord(value) && typeof value.id === "string" && Array.isArray(value.events) && value.events.every(isScoreEventShape) && (value.label === void 0 || typeof value.label === "string");
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isScoreEventShape(value) {
  if (!isRecord(value) || typeof value.id !== "string" || !isRecord(value.duration) || typeof value.duration.numerator !== "number" || typeof value.duration.denominator !== "number")
    return false;
  if (value.kind === "note")
    return isPitchShape(value.pitch);
  if (value.kind === "rest")
    return true;
  if (value.kind === "unpitched")
    return typeof value.displayStep === "string" && "ABCDEFG".includes(value.displayStep) && typeof value.displayOctave === "number" && (value.instrumentId === void 0 || typeof value.instrumentId === "string");
  return value.kind === "chord" && Array.isArray(value.pitches) && value.pitches.length > 0 && value.pitches.every(isPitchShape) && (value.pitchTies === void 0 || Array.isArray(value.pitchTies) && value.pitchTies.length === value.pitches.length && value.pitchTies.every((tie) => isRecord(tie) && Object.keys(tie).every((key) => key === "tieStart" || key === "tieStop") && (tie.tieStart === void 0 || typeof tie.tieStart === "boolean") && (tie.tieStop === void 0 || typeof tie.tieStop === "boolean")));
}
function isPitchShape(value) {
  return isRecord(value) && typeof value.step === "string" && "ABCDEFG".includes(value.step) && typeof value.alter === "number" && typeof value.octave === "number";
}
function isDurationShape(value) {
  return isRecord(value) && typeof value.numerator === "number" && typeof value.denominator === "number";
}
function isMeasureChangesShape(value) {
  if (!isRecord(value))
    return false;
  const allowedKeys = /* @__PURE__ */ new Set(["meter", "clef", "keySignature", "tempo"]);
  if (Object.keys(value).some((key) => !allowedKeys.has(key)))
    return false;
  if (value.meter !== void 0 && (!isRecord(value.meter) || typeof value.meter.beats !== "number" || typeof value.meter.beatUnit !== "number"))
    return false;
  if (value.clef !== void 0 && (!isRecord(value.clef) || typeof value.clef.sign !== "string"))
    return false;
  if (value.keySignature !== void 0 && (!isRecord(value.keySignature) || typeof value.keySignature.fifths !== "number" || typeof value.keySignature.mode !== "string"))
    return false;
  if (value.tempo !== void 0 && (!isRecord(value.tempo) || typeof value.tempo.beatsPerMinute !== "number" || typeof value.tempo.beatUnit !== "number"))
    return false;
  return true;
}
function sortObjectKeys(value) {
  if (Array.isArray(value))
    return value.map(sortObjectKeys);
  if (!isRecord(value))
    return value;
  return Object.fromEntries(Object.keys(value).sort().map((key) => [key, sortObjectKeys(value[key])]));
}

// dist/commands/transaction.js
function applyTransaction(document, commands) {
  if (!Array.isArray(commands)) {
    return {
      document,
      applied: false,
      diagnostics: [{ severity: "error", code: "TRANSACTION_INVALID_COMMANDS", message: "Transaction commands must be an array" }]
    };
  }
  if (commands.length === 0) {
    return {
      document,
      applied: false,
      diagnostics: [{ severity: "error", code: "TRANSACTION_EMPTY", message: "A transaction must contain at least one command" }]
    };
  }
  let candidate = document;
  const diagnostics = [];
  for (let index = 0; index < commands.length; index += 1) {
    let result2;
    try {
      result2 = applyCommand(candidate, commands[index]);
    } catch {
      return {
        document,
        applied: false,
        diagnostics: [
          { severity: "error", code: "TRANSACTION_ABORTED", message: `Transaction aborted at command ${index + 1}` },
          { severity: "error", code: "TRANSACTION_COMMAND_FAILED", message: `Command ${index + 1} could not be evaluated` }
        ]
      };
    }
    diagnostics.push(...result2.diagnostics);
    if (!result2.applied) {
      return {
        document,
        applied: false,
        diagnostics: [
          { severity: "error", code: "TRANSACTION_ABORTED", message: `Transaction aborted at command ${index + 1}` },
          ...diagnostics
        ]
      };
    }
    candidate = result2.document;
  }
  return { document: candidate, applied: true, diagnostics };
}

// dist/commands/history.js
function createHistory(document) {
  return { past: [], present: document, future: [] };
}
function applyHistoryCommand(history, command) {
  const result2 = applyCommand(history.present, command);
  if (!result2.applied)
    return { history, applied: false, diagnostics: result2.diagnostics };
  return {
    history: { past: [...history.past, history.present], present: result2.document, future: [] },
    applied: true,
    diagnostics: result2.diagnostics
  };
}
function applyHistoryTransaction(history, commands) {
  const result2 = applyTransaction(history.present, commands);
  if (!result2.applied)
    return { history, applied: false, diagnostics: result2.diagnostics };
  return {
    history: { past: [...history.past, history.present], present: result2.document, future: [] },
    applied: true,
    diagnostics: result2.diagnostics
  };
}
function undo(history) {
  const previous = history.past[history.past.length - 1];
  if (previous === void 0)
    return history;
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future]
  };
}
function redo(history) {
  const next = history.future[0];
  if (next === void 0)
    return history;
  return {
    past: [...history.past, history.present],
    present: next,
    future: history.future.slice(1)
  };
}

// dist/render/glyphs.js
var DEFINITIONS = [
  { id: "notehead-filled", name: "M Sharing filled notehead", provenance: "m-sharing-original", metrics: { width: 1.25, height: 0.85, advance: 1.35, baseline: 0.5 } },
  { id: "notehead-open", name: "M Sharing open notehead", provenance: "m-sharing-original", metrics: { width: 1.25, height: 0.85, advance: 1.35, baseline: 0.5 } },
  { id: "notehead-whole", name: "M Sharing whole notehead", provenance: "m-sharing-original", metrics: { width: 1.5, height: 0.9, advance: 1.6, baseline: 0.5 } },
  { id: "notehead-x", name: "M Sharing x percussion notehead", provenance: "m-sharing-original", metrics: { width: 1.25, height: 0.95, advance: 1.35, baseline: 0.5 } },
  { id: "notehead-diamond", name: "M Sharing diamond percussion notehead", provenance: "m-sharing-original", metrics: { width: 1.1, height: 1.1, advance: 1.25, baseline: 0.5 } },
  { id: "notehead-triangle", name: "M Sharing triangle percussion notehead", provenance: "m-sharing-original", metrics: { width: 1.25, height: 1.1, advance: 1.35, baseline: 0.5 } },
  { id: "notehead-square", name: "M Sharing square percussion notehead", provenance: "m-sharing-original", metrics: { width: 1.1, height: 1.1, advance: 1.25, baseline: 0.5 } },
  { id: "grace-slash", name: "M Sharing grace-note slash", provenance: "m-sharing-original", metrics: { width: 0.9, height: 0.9, advance: 0.9, baseline: 0.5 } },
  { id: "rest-whole", name: "M Sharing whole rest", provenance: "m-sharing-original", metrics: { width: 1.2, height: 0.55, advance: 1.4, baseline: 0.5 } },
  { id: "rest-half", name: "M Sharing half rest", provenance: "m-sharing-original", metrics: { width: 1.2, height: 0.55, advance: 1.4, baseline: 0.5 } },
  { id: "rest-quarter", name: "M Sharing quarter rest", provenance: "m-sharing-original", metrics: { width: 0.9, height: 0.75, advance: 1.1, baseline: 0.5 } },
  { id: "rest-short", name: "M Sharing short rest", provenance: "m-sharing-original", metrics: { width: 0.9, height: 0.75, advance: 1.1, baseline: 0.5 } },
  { id: "accidental-sharp", name: "M Sharing sharp", provenance: "m-sharing-original", metrics: { width: 0.65, height: 1.1, advance: 0.8, baseline: 0.5 } },
  { id: "accidental-flat", name: "M Sharing flat", provenance: "m-sharing-original", metrics: { width: 0.65, height: 1.1, advance: 0.8, baseline: 0.5 } },
  { id: "accidental-natural", name: "M Sharing natural", provenance: "m-sharing-original", metrics: { width: 0.65, height: 1.1, advance: 0.8, baseline: 0.5 } },
  { id: "accidental-double-sharp", name: "M Sharing double sharp", provenance: "m-sharing-original", metrics: { width: 0.8, height: 1.1, advance: 0.95, baseline: 0.5 } },
  { id: "accidental-double-flat", name: "M Sharing double flat", provenance: "m-sharing-original", metrics: { width: 0.8, height: 1.1, advance: 0.95, baseline: 0.5 } },
  { id: "dot", name: "M Sharing augmentation dot", provenance: "m-sharing-original", metrics: { width: 0.36, height: 0.36, advance: 0.5, baseline: 0.5 } },
  { id: "flag", name: "M Sharing rhythmic flag", provenance: "m-sharing-original", metrics: { width: 0.85, height: 2.05, advance: 0.9, baseline: 0.5 } },
  { id: "beam", name: "M Sharing beam", provenance: "m-sharing-original", metrics: { width: 1, height: 0.35, advance: 1, baseline: 0.5 } },
  { id: "stem", name: "M Sharing stem", provenance: "m-sharing-original", metrics: { width: 0.12, height: 3.5, advance: 0.12, baseline: 0.5 } },
  { id: "tie", name: "M Sharing tie", provenance: "m-sharing-original", metrics: { width: 1, height: 0.5, advance: 1, baseline: 0.5 } },
  { id: "slur", name: "M Sharing slur", provenance: "m-sharing-original", metrics: { width: 1, height: 1.2, advance: 1, baseline: 0.5 } },
  { id: "staff-line", name: "M Sharing staff line", provenance: "m-sharing-original", metrics: { width: 1, height: 0.1, advance: 1, baseline: 0.5 } },
  { id: "ledger-line", name: "M Sharing ledger line", provenance: "m-sharing-original", metrics: { width: 1.6, height: 0.1, advance: 1.6, baseline: 0.5 } },
  { id: "clef-g", name: "M Sharing G clef", provenance: "m-sharing-original", metrics: { width: 2.2, height: 6.7, advance: 2.5, baseline: 0.5 } },
  { id: "clef-f", name: "M Sharing F clef", provenance: "m-sharing-original", metrics: { width: 2, height: 2.8, advance: 2.3, baseline: 0.5 } },
  { id: "clef-c", name: "M Sharing C clef", provenance: "m-sharing-original", metrics: { width: 2, height: 2.6, advance: 2.3, baseline: 0.5 } },
  { id: "clef-percussion", name: "M Sharing percussion clef", provenance: "m-sharing-original", metrics: { width: 1.8, height: 3.2, advance: 2, baseline: 0.5 } },
  { id: "key-signature-sharp", name: "M Sharing key-signature sharp", provenance: "m-sharing-original", metrics: { width: 0.65, height: 1.1, advance: 0.8, baseline: 0.5 } },
  { id: "key-signature-flat", name: "M Sharing key-signature flat", provenance: "m-sharing-original", metrics: { width: 0.65, height: 1.1, advance: 0.8, baseline: 0.5 } },
  { id: "key-signature-natural", name: "M Sharing key-signature natural", provenance: "m-sharing-original", metrics: { width: 0.65, height: 1.1, advance: 0.8, baseline: 0.5 } },
  { id: "time-signature", name: "M Sharing time signature", provenance: "m-sharing-original", metrics: { width: 1.1, height: 2, advance: 1.3, baseline: 0.5 } },
  { id: "segno", name: "M Sharing segno navigation mark", provenance: "m-sharing-original", metrics: { width: 1.4, height: 2.2, advance: 1.6, baseline: 0.5 } },
  { id: "coda", name: "M Sharing coda navigation mark", provenance: "m-sharing-original", metrics: { width: 1.8, height: 1.8, advance: 2, baseline: 0.5 } },
  { id: "articulation-staccato", name: "M Sharing staccato articulation", provenance: "m-sharing-original", metrics: { width: 0.55, height: 0.55, advance: 0.7, baseline: 0.5 } },
  { id: "articulation-staccatissimo", name: "M Sharing staccatissimo articulation", provenance: "m-sharing-original", metrics: { width: 0.7, height: 0.8, advance: 0.85, baseline: 0.5 } },
  { id: "articulation-accent", name: "M Sharing accent articulation", provenance: "m-sharing-original", metrics: { width: 1, height: 0.8, advance: 1.1, baseline: 0.5 } },
  { id: "articulation-marcato", name: "M Sharing marcato articulation", provenance: "m-sharing-original", metrics: { width: 1, height: 0.9, advance: 1.1, baseline: 0.5 } },
  { id: "articulation-tenuto", name: "M Sharing tenuto articulation", provenance: "m-sharing-original", metrics: { width: 1, height: 0.35, advance: 1.1, baseline: 0.5 } },
  { id: "snap-pizzicato", name: "M Sharing snap-pizzicato string technique", provenance: "m-sharing-original", metrics: { width: 0.7, height: 0.7, advance: 0.8, baseline: 0.5 } },
  { id: "open-string", name: "M Sharing open-string symbol", provenance: "m-sharing-original", metrics: { width: 0.7, height: 0.7, advance: 0.8, baseline: 0.5 } },
  { id: "text-fallback", name: "M Sharing text fallback", provenance: "m-sharing-original", metrics: { width: 1, height: 1, advance: 1, baseline: 0.8 } }
];
var CATALOG2 = new Map(DEFINITIONS.map((definition) => [definition.id, definition]));
var GLYPH_CATALOG_VERSION = "phase-7-v4";
function glyphDefinition(id) {
  const definition = CATALOG2.get(id);
  if (definition === void 0)
    throw new Error(`Unknown glyph: ${id}`);
  return definition;
}
function glyphCatalog() {
  return DEFINITIONS;
}
function glyphIdForAccidental(alter) {
  if (alter === 1)
    return "accidental-sharp";
  if (alter === -1)
    return "accidental-flat";
  if (alter === 0)
    return "accidental-natural";
  if (alter === 2)
    return "accidental-double-sharp";
  if (alter === -2)
    return "accidental-double-flat";
  return void 0;
}
function articulationGlyphId(value) {
  if (value === "staccato")
    return "articulation-staccato";
  if (value === "staccatissimo")
    return "articulation-staccatissimo";
  if (value === "accent")
    return "articulation-accent";
  if (value === "strong-accent" || value === "marcato")
    return "articulation-marcato";
  if (value === "tenuto")
    return "articulation-tenuto";
  return void 0;
}

// dist/render/svg.js
var DEFAULT_OPTIONS2 = { padding: 8 };
function renderScoreSvg(geometry, options = {}) {
  const resolved = { ...DEFAULT_OPTIONS2, ...options };
  const diagnostics = [];
  const viewBox = paddedBounds(boundsIncludingTrebleClefs(geometry, options.document), resolved.padding);
  const width = options.width ?? viewBox.width;
  const height = options.height ?? viewBox.height;
  const body = [];
  body.push(`<title id="score-title">${escapeXml3(options.title ?? "M Sharing notation score")}</title>`);
  if (options.description !== void 0)
    body.push(`<desc id="score-description">${escapeXml3(options.description)}</desc>`);
  body.push(`<g id="score-geometry" data-kind="score" data-source-id="${escapeXml3(geometry.kind)}">`);
  for (const [staffIndex, staff] of geometry.staves.entries()) {
    const semanticStaff = findStaff2(options.document, staff.staffId);
    body.push(renderStaff(staff, semanticStaff, diagnostics, staffIndex + 1));
  }
  body.push("</g>");
  const attributes = [
    `xmlns="http://www.w3.org/2000/svg"`,
    `version="1.1"`,
    `width="${formatNumber(width)}"`,
    `height="${formatNumber(height)}"`,
    `viewBox="${formatNumber(viewBox.x)} ${formatNumber(viewBox.y)} ${formatNumber(viewBox.width)} ${formatNumber(viewBox.height)}"`,
    `preserveAspectRatio="xMidYMid meet"`,
    `role="img"`,
    `aria-labelledby="score-title${options.description === void 0 ? "" : " score-description"}"`,
    `data-renderer="m-sharing-notation-svg"`,
    `data-glyph-catalog="${GLYPH_CATALOG_VERSION}"`
  ];
  return { svg: `<svg ${attributes.join(" ")}>${body.join("")}</svg>`, diagnostics };
}
function renderStaff(staff, semanticStaff, diagnostics, readingOrder) {
  const children3 = staff.measures.map((measure, index) => renderMeasure(measure, semanticStaff?.measures.find((candidate) => candidate.id === measure.sourceId), diagnostics, `${readingOrder}.${index + 1}`)).join("");
  return `<g id="${idFor("staff", staff.staffId)}" data-kind="staff" data-source-id="${escapeXml3(staff.staffId)}" data-reading-order="${readingOrder}" aria-label="Staff ${escapeXml3(staff.staffId)}">${children3}</g>`;
}
function renderMeasure(measure, semanticMeasure, diagnostics, readingOrder) {
  const children3 = [];
  if (semanticMeasure !== void 0)
    children3.push(renderMeasureHeader(measure, semanticMeasure, diagnostics));
  children3.push(`<g id="${idFor("staff-geometry", measure.staff.sourceId)}" data-kind="staff-lines" data-source-id="${escapeXml3(measure.staff.sourceId)}">`);
  for (const [index, y] of measure.staff.lineY.entries()) {
    const glyph = glyphDefinition("staff-line");
    children3.push(`<line id="${idFor("staff-line", `${measure.staff.sourceId}-${index + 1}`)}" data-glyph-id="${glyph.id}" x1="${formatNumber(measure.staff.bounds.x)}" y1="${formatNumber(y)}" x2="${formatNumber(measure.staff.bounds.x + measure.staff.bounds.width)}" y2="${formatNumber(y)}" stroke="currentColor" stroke-width="${formatNumber(glyph.metrics.height)}" vector-effect="non-scaling-stroke"/>`);
  }
  children3.push("</g>");
  for (const [voiceIndex, voice] of measure.voices.entries())
    children3.push(renderVoice(voice, diagnostics, `${readingOrder}.${voiceIndex + 1}`));
  for (const tie of measure.ties)
    children3.push(renderTie(tie));
  for (const slur of measure.slurs)
    children3.push(renderSlur(slur));
  for (const mark of measure.marks)
    children3.push(renderMark(mark));
  return `<g id="${idFor("measure", measure.sourceId)}" data-kind="measure" data-source-id="${escapeXml3(measure.sourceId)}" data-reading-order="${readingOrder}" aria-label="Measure ${escapeXml3(measure.sourceId)}">${children3.join("")}</g>`;
}
function renderMeasureHeader(measure, semanticMeasure, diagnostics) {
  const firstLine = measure.staff.lineY[0];
  const secondLine = measure.staff.lineY[1];
  const staffSpace = firstLine !== void 0 && secondLine !== void 0 ? Math.abs(secondLine - firstLine) : 10;
  const centerY = (measure.staff.top + measure.staff.bottom) / 2;
  const startX = measure.staff.bounds.x + staffSpace * 1.5;
  const clefId = semanticMeasure.clef.sign === "G" ? "clef-g" : semanticMeasure.clef.sign === "F" ? "clef-f" : semanticMeasure.clef.sign === "C" ? "clef-c" : semanticMeasure.clef.sign === "percussion" ? "clef-percussion" : void 0;
  const clefLine = semanticMeasure.clef.line ?? 2;
  const clefReferenceY = measure.staff.lineY[clefLine - 1] ?? centerY;
  const children3 = [];
  let nextX = startX;
  if (clefId === void 0) {
    diagnostics.push({ severity: "warning", code: "SVG_MISSING_GLYPH", message: `No owned clef glyph for ${semanticMeasure.clef.sign} in ${semanticMeasure.id}` });
    children3.push(textGlyph(`${semanticMeasure.id}-clef`, "?", "text-fallback", nextX, centerY, staffSpace * 2, `clef ${semanticMeasure.clef.sign}`));
    nextX += staffSpace * 1.2;
  } else {
    children3.push(clefGlyph(`${semanticMeasure.id}-clef`, clefId, nextX, centerY, staffSpace, semanticMeasure.clef.octaveChange, clefReferenceY, clefLine));
    nextX += staffSpace * 2.4;
  }
  const fifths = semanticMeasure.keySignature.fifths;
  if (Math.abs(fifths) > 7) {
    diagnostics.push({ severity: "warning", code: "SVG_KEY_SIGNATURE_LIMIT", message: `Key signature ${fifths} exceeds the supported seven-accidental glyph range` });
  }
  const keyGlyph = fifths < 0 ? "key-signature-flat" : "key-signature-sharp";
  const keyCount = Math.min(7, Math.abs(fifths));
  for (let index = 0; index < keyCount; index += 1) {
    const y = centerY + (index % 4 - 1.5) * staffSpace;
    children3.push(accidentalGlyph(`${semanticMeasure.id}-key-${index + 1}`, keyGlyph, nextX + index * staffSpace * 0.7, y, staffSpace));
  }
  nextX += keyCount * staffSpace * 0.7 + (keyCount > 0 ? staffSpace * 0.4 : 0);
  children3.push(timeGlyph(`${semanticMeasure.id}-time`, semanticMeasure.meter.beats, semanticMeasure.meter.beatUnit, nextX, centerY, staffSpace));
  return `<g id="${idFor("measure-header", semanticMeasure.id)}" data-kind="measure-header" data-source-id="${escapeXml3(semanticMeasure.id)}" aria-label="Clef, key signature, and time signature">${children3.join("")}</g>`;
}
function clefGlyph(sourceId, glyph, x, centerY, staffSpace, octaveChange, referenceY = centerY, clefLine = 2) {
  const width = staffSpace * glyphDefinition(glyph).metrics.width;
  const height = staffSpace * glyphDefinition(glyph).metrics.height;
  const y = glyph === "clef-g" ? referenceY - staffSpace * 4.4 : centerY - height / 2;
  const bounds = { x, y, width, height };
  const path = glyph === "clef-g" ? trebleClefPath(x, referenceY, width, staffSpace) : glyph === "clef-f" ? `M ${formatNumber(x)} ${formatNumber(centerY - staffSpace * 0.35)} q ${formatNumber(width * 0.6)} ${formatNumber(-staffSpace * 0.45)} ${formatNumber(width)} 0 M ${formatNumber(x + width * 0.3)} ${formatNumber(centerY - staffSpace * 0.05)} h ${formatNumber(width * 0.65)} M ${formatNumber(x + width * 0.3)} ${formatNumber(centerY + staffSpace * 0.25)} h ${formatNumber(width * 0.65)}` : glyph === "clef-c" ? `M ${formatNumber(x + width * 0.9)} ${formatNumber(centerY - staffSpace * 0.7)} Q ${formatNumber(x)} ${formatNumber(centerY)} ${formatNumber(x + width * 0.9)} ${formatNumber(centerY + staffSpace * 0.7)} M ${formatNumber(x + width * 0.1)} ${formatNumber(centerY - staffSpace * 0.7)} v ${formatNumber(staffSpace * 1.4)} M ${formatNumber(x + width * 0.7)} ${formatNumber(centerY - staffSpace * 0.7)} v ${formatNumber(staffSpace * 1.4)}` : `M ${formatNumber(x + width * 0.35)} ${formatNumber(bounds.y)} V ${formatNumber(bounds.y + height)} M ${formatNumber(x + width * 0.65)} ${formatNumber(bounds.y)} V ${formatNumber(bounds.y + height)}`;
  const octave = octaveChange === void 0 ? "" : ` data-octave-change="${octaveChange}"`;
  const label = octaveChange === void 0 ? `clef ${glyph}` : `clef ${glyph} octave ${octaveChange}`;
  const reference = glyph === "clef-g" ? ` data-clef-line="${clefLine}" data-reference-y="${formatNumber(referenceY)}"` : "";
  const strokeWidth = Math.max(0.8, staffSpace * (glyph === "clef-g" ? 0.14 : 0.12));
  return `<g id="${idFor(glyph, sourceId)}" data-kind="${escapeXml3(label)}" data-source-id="${escapeXml3(sourceId)}" data-glyph-id="${glyph}"${octave}${reference} aria-label="${escapeXml3(label)}" data-bounds="${rectString(bounds)}"><path d="${path}" fill="none" stroke="currentColor" stroke-width="${formatNumber(strokeWidth)}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
}
function trebleClefPath(x, referenceY, width, staffSpace) {
  const point = (xRatio, yInStaffSpaces) => `${formatNumber(x + width * xRatio)} ${formatNumber(referenceY + staffSpace * yInStaffSpaces)}`;
  return [
    `M ${point(0.54, -4.4)}`,
    `C ${point(0.29, -4.05)} ${point(0.2, -3.52)} ${point(0.43, -3.05)}`,
    `C ${point(0.73, -2.45)} ${point(1, -2.48)} ${point(1.05, -3.04)}`,
    `C ${point(1.1, -3.59)} ${point(0.7, -4.08)} ${point(0.54, -4.4)}`,
    `C ${point(0.41, -3.48)} ${point(0.5, -2.48)} ${point(0.88, -1.87)}`,
    `C ${point(1.35, -1.15)} ${point(1.28, -0.55)} ${point(0.86, -0.12)}`,
    `C ${point(0.18, -0.3)} ${point(0.18, 0.53)} ${point(0.78, 0.8)}`,
    `C ${point(1.4, 1.1)} ${point(1.95, 0.5)} ${point(1.78, -0.13)}`,
    `C ${point(1.63, -0.73)} ${point(0.9, -1.11)} ${point(0.45, -0.68)}`,
    `C ${point(0.02, -0.27)} ${point(0.31, 0.51)} ${point(0.92, 0.55)}`,
    `C ${point(1.35, 0.58)} ${point(1.52, 0.2)} ${point(1.27, -0.07)}`,
    `C ${point(0.95, 0.15)} ${point(1.3, 0.78)} ${point(1.73, 1.1)}`,
    `C ${point(2.05, 1.45)} ${point(2.05, 2.16)} ${point(1.52, 2.12)}`,
    `C ${point(1.08, 2.1)} ${point(0.86, 1.72)} ${point(1.12, 1.49)}`,
    `C ${point(1.31, 1.33)} ${point(1.61, 1.53)} ${point(1.56, 1.75)}`
  ].join(" ");
}
function accidentalGlyph(sourceId, glyph, x, centerY, staffSpace) {
  const mapped = glyph === "key-signature-sharp" ? "accidental-sharp" : glyph === "key-signature-flat" ? "accidental-flat" : "accidental-natural";
  const bounds = { x, y: centerY - staffSpace * 0.55, width: staffSpace * 0.65, height: staffSpace * 1.1 };
  return glyphGroup(sourceId, glyph, bounds, `<path d="${accidentalPath(mapped, bounds.x, bounds.y, bounds.width, bounds.height)}" fill="currentColor"/>`, `key signature ${glyph}`);
}
function timeGlyph(sourceId, beats, beatUnit, x, centerY, staffSpace) {
  const glyph = glyphDefinition("time-signature");
  const bounds = { x, y: centerY - staffSpace, width: staffSpace * glyph.metrics.width, height: staffSpace * 2 };
  return `<g id="${idFor("time-signature", sourceId)}" data-kind="time-signature" data-source-id="${escapeXml3(sourceId)}" data-glyph-id="time-signature" aria-label="Time signature ${beats}/${beatUnit}" data-bounds="${rectString(bounds)}"><text x="${formatNumber(x + bounds.width / 2)}" y="${formatNumber(centerY - staffSpace * 0.25)}" text-anchor="middle" font-family="M Sharing Text, sans-serif" font-size="${formatNumber(staffSpace)}" fill="currentColor">${beats}</text><text x="${formatNumber(x + bounds.width / 2)}" y="${formatNumber(centerY + staffSpace * 0.75)}" text-anchor="middle" font-family="M Sharing Text, sans-serif" font-size="${formatNumber(staffSpace)}" fill="currentColor">${beatUnit}</text></g>`;
}
function glyphGroup(sourceId, glyph, bounds, body, label) {
  return `<g id="${idFor(glyph, sourceId)}" data-kind="${escapeXml3(label)}" data-source-id="${escapeXml3(sourceId)}" data-glyph-id="${glyph}" aria-label="${escapeXml3(label)}" data-bounds="${rectString(bounds)}">${body}</g>`;
}
function textGlyph(sourceId, value, glyph, x, centerY, height, label) {
  const bounds = { x, y: centerY - height / 2, width: height, height };
  return `<text id="${idFor(glyph, sourceId)}" data-kind="${escapeXml3(label)}" data-source-id="${escapeXml3(sourceId)}" data-glyph-id="${glyph}" x="${formatNumber(x + bounds.width / 2)}" y="${formatNumber(centerY)}" text-anchor="middle" dominant-baseline="middle" font-family="M Sharing Text, sans-serif" font-size="${formatNumber(height)}" fill="currentColor" aria-label="${escapeXml3(label)}">${escapeXml3(value)}</text>`;
}
function findStaff2(document, staffId) {
  return document?.parts.flatMap((part) => part.staves).find((staff) => staff.id === staffId);
}
function boundsIncludingTrebleClefs(geometry, document) {
  let top = geometry.bounds.y;
  let bottom = geometry.bounds.y + geometry.bounds.height;
  for (const staffLayout of geometry.staves) {
    const semanticStaff = findStaff2(document, staffLayout.staffId);
    if (semanticStaff === void 0)
      continue;
    for (const measure of staffLayout.measures) {
      const semanticMeasure = semanticStaff.measures.find((candidate) => candidate.id === measure.sourceId);
      if (semanticMeasure?.clef.sign !== "G")
        continue;
      const firstLine = measure.staff.lineY[0];
      const secondLine = measure.staff.lineY[1];
      const staffSpace = firstLine !== void 0 && secondLine !== void 0 ? Math.abs(secondLine - firstLine) : 10;
      const line = semanticMeasure.clef.line ?? 2;
      const referenceY = measure.staff.lineY[line - 1] ?? (measure.staff.top + measure.staff.bottom) / 2;
      const clefTop = referenceY - staffSpace * 4.4;
      const clefBottom = clefTop + staffSpace * glyphDefinition("clef-g").metrics.height;
      const halfStroke = Math.max(0.8, staffSpace * 0.14) / 2;
      top = Math.min(top, clefTop - halfStroke);
      bottom = Math.max(bottom, clefBottom + halfStroke);
    }
  }
  return { ...geometry.bounds, y: top, height: bottom - top };
}
function renderVoice(voice, diagnostics, readingOrder) {
  const children3 = [];
  for (const notehead2 of voice.noteheads)
    children3.push(renderNotehead(notehead2));
  for (const stem of voice.stems)
    children3.push(renderStem(stem));
  for (const rest of voice.rests)
    children3.push(renderRest(rest));
  for (const accidental of voice.accidentals)
    children3.push(renderAccidental(accidental, diagnostics));
  for (const dot of voice.dots)
    children3.push(renderDot(dot));
  for (const flag of voice.flags)
    children3.push(renderFlag(flag));
  for (const beam of voice.beams)
    children3.push(renderBeam(beam));
  return `<g id="${idFor("voice", voice.voiceId)}" data-kind="voice" data-source-id="${escapeXml3(voice.voiceId)}" data-reading-order="${readingOrder}" aria-label="Voice ${escapeXml3(voice.voiceId)}">${children3.join("")}</g>`;
}
function renderNotehead(item) {
  const glyph = item.noteheadShape === "x" ? "notehead-x" : item.noteheadShape === "diamond" ? "notehead-diamond" : item.noteheadShape === "triangle" ? "notehead-triangle" : item.noteheadShape === "square" ? "notehead-square" : item.filled ? "notehead-filled" : item.bounds.width > item.bounds.height * 1.4 ? "notehead-whole" : "notehead-open";
  const definition = glyphDefinition(glyph);
  const staffSpace = item.bounds.height / 0.85;
  const ledgerLines = renderLedgerLines(item, staffSpace);
  const note = element(item, glyph, noteheadMarkup(item, glyph), `${item.grace ? "grace note" : item.unpitched ? "unpitched note" : "note"} ${item.pitch.step}${item.pitch.octave}`, definition.id, item.eventId, `${item.sourceId}-pitch-${item.pitchIndex}`, item.instrumentId);
  const slash = item.graceSlash ? glyphGroup(`${item.sourceId}-slash`, "grace-slash", item.bounds, `<path d="M ${formatNumber(item.bounds.x)} ${formatNumber(item.bounds.y + item.bounds.height)} L ${formatNumber(item.bounds.x + item.bounds.width)} ${formatNumber(item.bounds.y)}" stroke="currentColor" stroke-width="${formatNumber(Math.max(0.08, item.bounds.height * 0.12))}"/>`, "grace slash") : "";
  return `${ledgerLines}${note}${slash}`;
}
function noteheadMarkup(item, glyph) {
  const { x, y, width: w, height: h } = item.bounds;
  const { x: cx, y: cy } = item.center;
  const stroke = `stroke="currentColor" stroke-width="${formatNumber(Math.max(0.08, h * 0.12))}"`;
  if (glyph === "notehead-x")
    return `path d="M ${formatNumber(x)} ${formatNumber(y)} L ${formatNumber(x + w)} ${formatNumber(y + h)} M ${formatNumber(x + w)} ${formatNumber(y)} L ${formatNumber(x)} ${formatNumber(y + h)}" ${stroke} fill="none"`;
  if (glyph === "notehead-diamond")
    return `polygon points="${formatNumber(cx)},${formatNumber(y)} ${formatNumber(x + w)},${formatNumber(cy)} ${formatNumber(cx)},${formatNumber(y + h)} ${formatNumber(x)},${formatNumber(cy)}" ${stroke} fill="${item.filled ? "currentColor" : "none"}"`;
  if (glyph === "notehead-triangle")
    return `polygon points="${formatNumber(cx)},${formatNumber(y)} ${formatNumber(x + w)},${formatNumber(y + h)} ${formatNumber(x)},${formatNumber(y + h)}" ${stroke} fill="${item.filled ? "currentColor" : "none"}"`;
  if (glyph === "notehead-square")
    return `rect x="${formatNumber(x)}" y="${formatNumber(y)}" width="${formatNumber(w)}" height="${formatNumber(h)}" ${stroke} fill="${item.filled ? "currentColor" : "none"}"`;
  return `ellipse cx="${formatNumber(cx)}" cy="${formatNumber(cy)}" rx="${formatNumber(w / 2)}" ry="${formatNumber(h / 2)}" transform="rotate(-20 ${formatNumber(cx)} ${formatNumber(cy)})" fill="${item.filled ? "currentColor" : "none"}" ${stroke}`;
}
function renderLedgerLines(item, staffSpace) {
  const positions = [];
  if (item.staffPosition < 0) {
    for (let position = -2; position >= item.staffPosition; position -= 2)
      positions.push(position);
  } else if (item.staffPosition > 8) {
    for (let position = 10; position <= item.staffPosition; position += 2)
      positions.push(position);
  }
  return positions.map((position) => {
    const y = item.center.y + (item.staffPosition - position) * staffSpace / 2;
    const width = staffSpace * glyphDefinition("ledger-line").metrics.width;
    const bounds = { x: item.center.x - width / 2, y: y - staffSpace * 0.05, width, height: staffSpace * 0.1 };
    return glyphGroup(`${item.sourceId}-ledger-${position}`, "ledger-line", bounds, `<line x1="${formatNumber(bounds.x)}" y1="${formatNumber(y)}" x2="${formatNumber(bounds.x + bounds.width)}" y2="${formatNumber(y)}" stroke="currentColor" stroke-width="${formatNumber(bounds.height)}"/>`, `ledger line ${position}`);
  }).join("");
}
function renderStem(item) {
  const glyph = glyphDefinition("stem");
  return element(item, glyph.id, `line x1="${formatNumber(item.start.x)}" y1="${formatNumber(item.start.y)}" x2="${formatNumber(item.end.x)}" y2="${formatNumber(item.end.y)}" stroke="currentColor" stroke-width="${formatNumber(glyph.metrics.width)}"`, `stem ${item.direction}`, glyph.id, item.eventId, `${item.sourceId}-stem-${item.pitchIndex}`);
}
function renderRest(item) {
  const value = item.duration.numerator / item.duration.denominator;
  const glyph = value >= 1 ? "rest-whole" : value >= 0.5 ? "rest-half" : value >= 0.125 ? "rest-quarter" : "rest-short";
  const definition = glyphDefinition(glyph);
  const x = item.bounds.x;
  const y = item.bounds.y;
  const w = item.bounds.width;
  const h = item.bounds.height;
  const path = glyph === "rest-whole" ? `M ${formatNumber(x)} ${formatNumber(y)} h ${formatNumber(w)} v ${formatNumber(h / 2)} h ${formatNumber(-w)} z` : glyph === "rest-half" ? `M ${formatNumber(x)} ${formatNumber(y + h / 2)} h ${formatNumber(w)} v ${formatNumber(h / 2)} h ${formatNumber(-w)} z` : `M ${formatNumber(x + w * 0.45)} ${formatNumber(y)} l ${formatNumber(w * 0.25)} ${formatNumber(h * 0.28)} l ${formatNumber(-w * 0.25)} ${formatNumber(h * 0.28)} l ${formatNumber(w * 0.25)} ${formatNumber(h * 0.28)} l ${formatNumber(-w * 0.35)} ${formatNumber(h * 0.19)} h ${formatNumber(w * 0.2)} v ${formatNumber(-h * 0.9)} z`;
  return element(item, glyph, `path d="${path}" fill="currentColor"`, "rest", definition.id, item.eventId);
}
function renderAccidental(item, diagnostics) {
  const glyph = glyphIdForAccidental(item.alter);
  if (glyph === void 0) {
    diagnostics.push({ severity: "warning", code: "SVG_MISSING_GLYPH", message: `No owned accidental glyph for alter ${item.alter} on ${item.eventId}` });
    return textElement(item, "?", "text-fallback", `accidental alter ${item.alter}`);
  }
  const x = item.bounds.x;
  const y = item.bounds.y;
  const w = item.bounds.width;
  const h = item.bounds.height;
  const path = accidentalPath(glyph, x, y, w, h);
  return element(item, glyph, `path d="${path}" fill="currentColor"`, `accidental ${item.alter}`, glyph, item.eventId, `${item.sourceId}-accidental-${item.pitchIndex}`);
}
function renderDot(item) {
  return element(item, "dot", `circle cx="${formatNumber(item.center.x)}" cy="${formatNumber(item.center.y)}" r="${formatNumber(item.bounds.width / 2)}" fill="currentColor"`, "augmentation dot", "dot", item.eventId);
}
function renderFlag(item) {
  const x = item.bounds.x;
  const y = item.bounds.y;
  const w = item.bounds.width;
  const h = item.bounds.height;
  const step = h / item.count;
  const paths = Array.from({ length: item.count }, (_, index) => {
    const offset = index * step;
    return `M ${formatNumber(x)} ${formatNumber(y + offset)} q ${formatNumber(w * 0.75)} ${formatNumber(step * 0.15)} ${formatNumber(w)} ${formatNumber(step * 0.48)} q ${formatNumber(-w * 0.45)} ${formatNumber(-step * 0.2)} ${formatNumber(-w)} ${formatNumber(-step * 0.1)}`;
  }).join(" ");
  return element(item, "flag", `path d="${paths}" fill="none" stroke="currentColor" stroke-width="${formatNumber(Math.max(0.1, w * 0.16))}"`, `${item.count}-flag ${item.direction}`, "flag", item.eventId);
}
function renderBeam(item) {
  return element(item, "beam", `polygon points="${item.polygon.map(pointString).join(" ")}" fill="currentColor"`, `beam ${item.direction}`, "beam");
}
function renderTie(item) {
  const midX = (item.start.x + item.end.x) / 2;
  const lift = Math.max(0.4, item.bounds.height * 1.8);
  const path = `M ${pointString(item.start)} C ${formatNumber(midX)} ${formatNumber(item.start.y + lift)} ${formatNumber(midX)} ${formatNumber(item.end.y + lift)} ${pointString(item.end)}`;
  return element(item, "tie", `path d="${path}" fill="none" stroke="currentColor" stroke-width="0.8"`, `tie ${item.fromEventId} to ${item.toEventId}`, "tie", `${item.fromEventId} ${item.toEventId}`);
}
function renderSlur(item) {
  const path = `M ${pointString(item.start)} Q ${pointString(item.control)} ${pointString(item.end)}`;
  return element(item, "slur", `path d="${path}" fill="none" stroke="currentColor" stroke-width="0.8"`, `slur ${item.fromEventId} to ${item.toEventId}`, "slur", `${item.fromEventId} ${item.toEventId}`);
}
function renderMark(item) {
  const event = item.eventId === void 0 ? "" : ` data-event-id="${escapeXml3(item.eventId)}"`;
  const verse = item.verse === void 0 ? "" : ` data-verse="${escapeXml3(item.verse)}"`;
  const placement = item.placement === void 0 ? "" : ` data-placement="${item.placement}"`;
  if (item.kind === "direction" && (item.value === "segno" || item.value === "coda"))
    return navigationGlyph(item, item.value, event);
  if (item.kind === "hairpin")
    return renderHairpin(item, placement);
  if (item.kind === "technique" && item.value === "snap-pizzicato")
    return renderSnapPizzicato(item, event, placement);
  if (item.kind === "technique" && item.value === "open-string")
    return renderOpenString(item, event, placement);
  if (item.kind === "articulation") {
    const glyph = articulationGlyphId(item.value);
    if (glyph !== void 0)
      return renderArticulation(item, glyph, placement);
  }
  const ariaLabel = item.kind === "lyric-hyphen" ? "lyric syllable separator" : item.value;
  return `<text id="${idFor(item.kind, item.sourceId)}" data-kind="${item.kind}" data-source-id="${escapeXml3(item.sourceId)}"${event}${verse}${placement} data-glyph-id="text-fallback" x="${formatNumber(item.anchor.x)}" y="${formatNumber(item.anchor.y)}" text-anchor="middle" dominant-baseline="middle" font-family="M Sharing Text, sans-serif" font-size="${formatNumber(Math.max(6, item.bounds.height * 0.9))}" fill="currentColor" aria-label="${escapeXml3(ariaLabel)}">${escapeXml3(item.value)}</text>`;
}
function renderSnapPizzicato(item, event, placement) {
  const definition = glyphDefinition("snap-pizzicato");
  const radius = Math.min(item.bounds.width, item.bounds.height) * 0.32;
  const strokeWidth = Math.max(0.8, radius * 0.28);
  const { x, y } = item.anchor;
  const circle = `<circle cx="${formatNumber(x)}" cy="${formatNumber(y)}" r="${formatNumber(radius)}" fill="none" stroke="currentColor" stroke-width="${formatNumber(strokeWidth)}"/>`;
  const line = `<path d="M ${formatNumber(x)} ${formatNumber(y - radius)} V ${formatNumber(y + radius * 0.3)}" fill="none" stroke="currentColor" stroke-width="${formatNumber(strokeWidth)}" stroke-linecap="round"/>`;
  return `<g id="${idFor("technique", item.sourceId)}" data-kind="technique" data-source-id="${escapeXml3(item.sourceId)}"${event}${placement} data-glyph-id="${definition.id}" aria-label="snap-pizzicato" data-bounds="${rectString(item.bounds)}">${circle}${line}</g>`;
}
function renderOpenString(item, event, placement) {
  const definition = glyphDefinition("open-string");
  const radius = Math.min(item.bounds.width, item.bounds.height) * 0.32;
  const strokeWidth = Math.max(0.8, radius * 0.28);
  const circle = `<circle cx="${formatNumber(item.anchor.x)}" cy="${formatNumber(item.anchor.y)}" r="${formatNumber(radius)}" fill="none" stroke="currentColor" stroke-width="${formatNumber(strokeWidth)}"/>`;
  return `<g id="${idFor("technique", item.sourceId)}" data-kind="technique" data-source-id="${escapeXml3(item.sourceId)}"${event}${placement} data-glyph-id="${definition.id}" aria-label="open-string" data-bounds="${rectString(item.bounds)}">${circle}</g>`;
}
function renderHairpin(item, placement) {
  const { x, width, height } = item.bounds;
  const centerY = item.anchor.y;
  const halfGap = height * 0.38;
  const startClosed = item.value === "crescendo";
  const upperStart = startClosed ? centerY : centerY - halfGap;
  const lowerStart = startClosed ? centerY : centerY + halfGap;
  const upperEnd = startClosed ? centerY - halfGap : centerY;
  const lowerEnd = startClosed ? centerY + halfGap : centerY;
  const strokeWidth = Math.max(0.7, height * 0.09);
  const body = `path d="M ${formatNumber(x)} ${formatNumber(upperStart)} L ${formatNumber(x + width)} ${formatNumber(upperEnd)} M ${formatNumber(x)} ${formatNumber(lowerStart)} L ${formatNumber(x + width)} ${formatNumber(lowerEnd)}" fill="none" stroke="currentColor" stroke-width="${formatNumber(strokeWidth)}" stroke-linecap="round"`;
  return `<g id="${idFor("hairpin", item.sourceId)}" data-kind="hairpin" data-source-id="${escapeXml3(item.sourceId)}"${placement} data-type="${escapeXml3(item.value)}" aria-label="${escapeXml3(item.value)} hairpin" data-bounds="${rectString(item.bounds)}">${shapeMarkup(body)}</g>`;
}
function renderArticulation(item, glyph, placement) {
  const { x, y, width, height } = item.bounds;
  const centerX = item.anchor.x;
  const centerY = item.anchor.y;
  const strokeWidth = Math.max(0.8, height * 0.14);
  let body;
  if (glyph === "articulation-staccato") {
    body = `circle cx="${formatNumber(centerX)}" cy="${formatNumber(centerY)}" r="${formatNumber(Math.min(width, height) * 0.17)}" fill="currentColor"`;
  } else if (glyph === "articulation-staccatissimo") {
    body = `path d="M ${formatNumber(centerX - width * 0.24)} ${formatNumber(centerY - height * 0.15)} L ${formatNumber(centerX + width * 0.24)} ${formatNumber(centerY - height * 0.15)} L ${formatNumber(centerX)} ${formatNumber(centerY + height * 0.28)} Z" fill="currentColor"`;
  } else if (glyph === "articulation-accent") {
    body = `path d="M ${formatNumber(x + width * 0.18)} ${formatNumber(y + height * 0.18)} L ${formatNumber(x + width * 0.82)} ${formatNumber(centerY)} L ${formatNumber(x + width * 0.18)} ${formatNumber(y + height * 0.82)}" fill="none" stroke="currentColor" stroke-width="${formatNumber(strokeWidth)}" stroke-linecap="round" stroke-linejoin="round"`;
  } else if (glyph === "articulation-marcato") {
    body = `path d="M ${formatNumber(x + width * 0.18)} ${formatNumber(y + height * 0.78)} L ${formatNumber(centerX)} ${formatNumber(y + height * 0.18)} L ${formatNumber(x + width * 0.82)} ${formatNumber(y + height * 0.78)}" fill="none" stroke="currentColor" stroke-width="${formatNumber(strokeWidth)}" stroke-linecap="round" stroke-linejoin="round"`;
  } else {
    body = `path d="M ${formatNumber(x + width * 0.16)} ${formatNumber(centerY)} H ${formatNumber(x + width * 0.84)}" fill="none" stroke="currentColor" stroke-width="${formatNumber(strokeWidth)}" stroke-linecap="round"`;
  }
  return `<g id="${idFor(glyph, item.sourceId)}" data-kind="articulation" data-source-id="${escapeXml3(item.sourceId)}"${item.eventId === void 0 ? "" : ` data-event-id="${escapeXml3(item.eventId)}"`}${placement} data-glyph-id="${glyph}" aria-label="${escapeXml3(item.value)}" data-bounds="${rectString(item.bounds)}">${shapeMarkup(body)}</g>`;
}
function navigationGlyph(item, glyph, event) {
  const definition = glyphDefinition(glyph);
  const width = item.bounds.width;
  const height = item.bounds.height;
  const x = item.anchor.x - width / 2;
  const y = item.anchor.y - height / 2;
  const body = glyph === "segno" ? `<path d="M ${formatNumber(x + width * 0.72)} ${formatNumber(y)} C ${formatNumber(x + width * 0.15)} ${formatNumber(y + height * 0.12)} ${formatNumber(x + width * 0.85)} ${formatNumber(y + height * 0.42)} ${formatNumber(x + width * 0.28)} ${formatNumber(y + height * 0.58)} C ${formatNumber(x - width * 0.12)} ${formatNumber(y + height * 0.82)} ${formatNumber(x + width * 0.7)} ${formatNumber(y + height * 0.9)} ${formatNumber(x + width * 0.42)} ${formatNumber(y + height)}" fill="none" stroke="currentColor" stroke-width="${formatNumber(Math.max(0.8, height * 0.11))}"/><path d="M ${formatNumber(x + width * 0.18)} ${formatNumber(y + height * 0.05)} L ${formatNumber(x + width * 0.82)} ${formatNumber(y + height * 0.95)} M ${formatNumber(x + width * 0.82)} ${formatNumber(y + height * 0.05)} L ${formatNumber(x + width * 0.18)} ${formatNumber(y + height * 0.95)}" stroke="currentColor" stroke-width="${formatNumber(Math.max(0.7, height * 0.09))}"/>` : `<circle cx="${formatNumber(x + width * 0.5)}" cy="${formatNumber(y + height * 0.5)}" r="${formatNumber(Math.min(width, height) * 0.34)}" fill="none" stroke="currentColor" stroke-width="${formatNumber(Math.max(0.8, height * 0.1))}"/><path d="M ${formatNumber(x + width * 0.5)} ${formatNumber(y)} V ${formatNumber(y + height)} M ${formatNumber(x)} ${formatNumber(y + height * 0.5)} H ${formatNumber(x + width)}" stroke="currentColor" stroke-width="${formatNumber(Math.max(0.7, height * 0.09))}"/>`;
  return `<g id="${idFor(glyph, item.sourceId)}" data-kind="navigation" data-source-id="${escapeXml3(item.sourceId)}"${event} data-glyph-id="${definition.id}" aria-label="${glyph}" data-bounds="${rectString(item.bounds)}">${body}</g>`;
}
function element(item, glyph, body, label, catalogGlyph = glyph, eventId, identity = item.sourceId, instrumentId) {
  const event = eventId === void 0 ? "" : ` data-event-id="${escapeXml3(eventId)}"`;
  const instrument = instrumentId === void 0 ? "" : ` data-instrument-id="${escapeXml3(instrumentId)}"`;
  return `<g id="${idFor(glyph, identity)}" data-kind="${escapeXml3(label)}" data-source-id="${escapeXml3(item.sourceId)}"${event}${instrument} data-glyph-id="${catalogGlyph}" aria-label="${escapeXml3(label)}" data-bounds="${rectString(item.bounds)}">${shapeMarkup(body)}</g>`;
}
function textElement(item, value, glyph, label) {
  return `<text id="${idFor(glyph, item.sourceId)}" data-kind="${escapeXml3(label)}" data-source-id="${escapeXml3(item.sourceId)}" data-glyph-id="text-fallback" x="${formatNumber(item.bounds.x + item.bounds.width / 2)}" y="${formatNumber(item.bounds.y + item.bounds.height / 2)}" text-anchor="middle" dominant-baseline="middle" font-family="M Sharing Text, sans-serif" font-size="${formatNumber(Math.max(6, item.bounds.height))}" fill="currentColor" aria-label="${escapeXml3(label)}">${escapeXml3(value)}</text>`;
}
function shapeMarkup(attributes) {
  const space = attributes.indexOf(" ");
  const tag = space === -1 ? attributes : attributes.slice(0, space);
  const rest = space === -1 ? "" : attributes.slice(space + 1);
  return `<${tag}${rest.length === 0 ? "" : ` ${rest}`}/>`;
}
function accidentalPath(glyph, x, y, width, height) {
  const mid = y + height / 2;
  if (glyph === "accidental-sharp")
    return `M ${formatNumber(x + width * 0.35)} ${formatNumber(y)} v ${formatNumber(height)} M ${formatNumber(x + width * 0.78)} ${formatNumber(y)} v ${formatNumber(height)} M ${formatNumber(x)} ${formatNumber(mid - height * 0.12)} h ${formatNumber(width)} M ${formatNumber(x)} ${formatNumber(mid + height * 0.2)} h ${formatNumber(width)}`;
  if (glyph === "accidental-flat")
    return `M ${formatNumber(x + width * 0.25)} ${formatNumber(y)} v ${formatNumber(height)} q ${formatNumber(width * 0.8)} ${formatNumber(-height * 0.05)} 0 ${formatNumber(-height * 0.28)} q ${formatNumber(-width * 0.5)} ${formatNumber(-height * 0.12)} 0 ${formatNumber(-height * 0.22)}`;
  if (glyph === "accidental-natural")
    return `M ${formatNumber(x + width * 0.35)} ${formatNumber(y)} v ${formatNumber(height)} M ${formatNumber(x + width * 0.8)} ${formatNumber(y + height * 0.2)} v ${formatNumber(height * 0.8)} M ${formatNumber(x + width * 0.35)} ${formatNumber(y + height * 0.48)} l ${formatNumber(width * 0.45)} ${formatNumber(-height * 0.18)} M ${formatNumber(x + width * 0.35)} ${formatNumber(y + height * 0.72)} l ${formatNumber(width * 0.45)} ${formatNumber(-height * 0.18)}`;
  if (glyph === "accidental-double-sharp")
    return `M ${formatNumber(x)} ${formatNumber(y + height * 0.15)} l ${formatNumber(width)} ${formatNumber(height * 0.7)} M ${formatNumber(width + x)} ${formatNumber(y + height * 0.15)} l ${formatNumber(-width)} ${formatNumber(height * 0.7)} M ${formatNumber(x + width * 0.5)} ${formatNumber(y)} v ${formatNumber(height)}`;
  return `M ${formatNumber(x + width * 0.1)} ${formatNumber(y + height * 0.25)} q ${formatNumber(width * 0.8)} ${formatNumber(-height * 0.3)} ${formatNumber(width * 0.8)} ${formatNumber(height * 0.18)} q 0 ${formatNumber(height * 0.3)} ${formatNumber(-width * 0.8)} ${formatNumber(height * 0.14)} M ${formatNumber(x + width * 0.1)} ${formatNumber(y + height * 0.55)} q ${formatNumber(width * 0.8)} ${formatNumber(-height * 0.3)} ${formatNumber(width * 0.8)} ${formatNumber(height * 0.18)} q 0 ${formatNumber(height * 0.3)} ${formatNumber(-width * 0.8)} ${formatNumber(height * 0.14)}`;
}
function paddedBounds(bounds, padding) {
  return { x: bounds.x - padding, y: bounds.y - padding, width: Math.max(1, bounds.width + padding * 2), height: Math.max(1, bounds.height + padding * 2) };
}
function idFor(kind, sourceId) {
  return `msharing-${kind}-${sourceId.replace(/[^A-Za-z0-9_.:-]+/g, "-")}`;
}
function pointString(point) {
  return `${formatNumber(point.x)},${formatNumber(point.y)}`;
}
function rectString(rect) {
  return `${formatNumber(rect.x)},${formatNumber(rect.y)},${formatNumber(rect.width)},${formatNumber(rect.height)}`;
}
function formatNumber(value) {
  return Number(value.toFixed(6)).toString();
}
function escapeXml3(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

// dist/render/layout.js
function renderScoreLayoutSvg(geometry, layout, options = {}) {
  const placements = collectPlacements(geometry, layout);
  const eventPlacements = collectEventPlacements(geometry, placements);
  const diagnostics = [];
  const reportedSpans = /* @__PURE__ */ new Set();
  const pages = [];
  for (const page of layout.pages) {
    const pagePlacements = /* @__PURE__ */ new Map();
    for (const system of page.systems) {
      for (const staff of system.staves) {
        for (const measure of staff.measures) {
          const placement = placements.get(placementKey(measure.staffId, measure.sourceId));
          if (placement !== void 0)
            pagePlacements.set(placementKey(measure.staffId, measure.sourceId), placement);
        }
      }
    }
    const staves = geometry.staves.map((staff) => {
      const measures = staff.measures.flatMap((measure) => {
        const placement = pagePlacements.get(placementKey(staff.staffId, measure.sourceId));
        if (placement === void 0)
          return [];
        const moved = translateCoordinates(measure, placement.dx, placement.dy);
        const ties = relocateSpans(measure.ties, placement, eventPlacements, diagnostics, reportedSpans);
        const slurs = relocateSpans(measure.slurs, placement, eventPlacements, diagnostics, reportedSpans);
        return [{ ...moved, ties, slurs }];
      });
      return {
        ...staff,
        measures,
        bounds: measures.length > 0 ? unionBounds2(measures.map((measure) => measure.bounds)) : { x: 0, y: 0, width: 0, height: 0 }
      };
    });
    const pageGeometry = {
      kind: "score-geometry",
      bounds: { x: 0, y: 0, width: page.width, height: page.height },
      staves
    };
    const pageTitle = layout.mode === "page" ? `${options.title ?? "M Sharing notation score"}, page ${page.pageIndex + 1}` : options.title;
    const rendered = renderScoreSvg(pageGeometry, {
      ...options,
      ...pageTitle === void 0 ? {} : { title: pageTitle },
      width: page.width,
      height: page.height,
      padding: options.padding ?? 0
    });
    diagnostics.push(...rendered.diagnostics);
    pages.push({ pageIndex: page.pageIndex, width: page.width, height: page.height, svg: rendered.svg });
  }
  return { mode: layout.mode, pages, diagnostics };
}
function collectPlacements(geometry, layout) {
  const sourceMeasures = /* @__PURE__ */ new Map();
  for (const staff of geometry.staves) {
    for (const measure of staff.measures)
      sourceMeasures.set(placementKey(staff.staffId, measure.sourceId), measure);
  }
  const placements = /* @__PURE__ */ new Map();
  for (const system of layout.systems) {
    for (const staff of system.staves) {
      for (const measure of staff.measures) {
        const source = sourceMeasures.get(placementKey(staff.staffId, measure.sourceId));
        if (source === void 0)
          continue;
        placements.set(placementKey(staff.staffId, measure.sourceId), {
          ...measure,
          pageIndex: system.pageIndex,
          systemIndex: system.systemIndex,
          dx: measure.bounds.x - source.bounds.x,
          dy: measure.bounds.y - source.bounds.y
        });
      }
    }
  }
  return placements;
}
function collectEventPlacements(geometry, placements) {
  const result2 = /* @__PURE__ */ new Map();
  for (const staff of geometry.staves) {
    for (const measure of staff.measures) {
      const placement = placements.get(placementKey(staff.staffId, measure.sourceId));
      if (placement === void 0)
        continue;
      for (const voice of measure.voices) {
        for (const anchor of voice.anchors)
          result2.set(anchor.eventId, placement);
      }
    }
  }
  return result2;
}
function relocateSpans(spans, fallback, eventPlacements, diagnostics, reportedSpans) {
  const result2 = [];
  for (const span of spans) {
    const from = eventPlacements.get(span.fromEventId);
    const to = eventPlacements.get(span.toEventId);
    if (from !== void 0 && to !== void 0 && (from.pageIndex !== to.pageIndex || from.systemIndex !== to.systemIndex)) {
      const key = `${span.kind}:${span.sourceId}`;
      if (!reportedSpans.has(key)) {
        reportedSpans.add(key);
        diagnostics.push({
          severity: "warning",
          code: "LAYOUT_SPAN_CROSSES_SYSTEM",
          message: `${span.kind} ${span.sourceId} crosses a system or page break and was omitted from this layout render`
        });
      }
      continue;
    }
    result2.push(translateSpan(span, fallback, from ?? fallback, to ?? fallback));
  }
  return result2;
}
function translateSpan(span, fallback, from, to) {
  const moved = translateCoordinates(span, fallback.dx, fallback.dy);
  const fromDx = from.dx - fallback.dx;
  const fromDy = from.dy - fallback.dy;
  const toDx = to.dx - fallback.dx;
  const toDy = to.dy - fallback.dy;
  const midDx = (fromDx + toDx) / 2;
  const midDy = (fromDy + toDy) / 2;
  const deltas = "control" in span ? [{ dx: 0, dy: 0 }, { dx: fromDx, dy: fromDy }, { dx: midDx, dy: midDy }, { dx: toDx, dy: toDy }] : [{ dx: 0, dy: 0 }, { dx: fromDx, dy: fromDy }, { dx: toDx, dy: toDy }];
  const minDx = Math.min(...deltas.map(({ dx }) => dx));
  const maxDx = Math.max(...deltas.map(({ dx }) => dx));
  const minDy = Math.min(...deltas.map(({ dy }) => dy));
  const maxDy = Math.max(...deltas.map(({ dy }) => dy));
  const bounds = {
    ...moved.bounds,
    x: moved.bounds.x + minDx,
    y: moved.bounds.y + minDy,
    width: moved.bounds.width + maxDx - minDx,
    height: moved.bounds.height + maxDy - minDy
  };
  const start = translatePoint(moved.start, fromDx, fromDy);
  const end = translatePoint(moved.end, toDx, toDy);
  if ("control" in span) {
    const movedSlur = moved;
    return { ...movedSlur, start, control: translatePoint(movedSlur.control, midDx, midDy), end, bounds };
  }
  return { ...moved, start, end, bounds };
}
function translateCoordinates(value, dx, dy, parentKey = "") {
  if (Array.isArray(value)) {
    return value.map((item) => translateCoordinates(item, dx, dy, parentKey));
  }
  if (value === null || typeof value !== "object") {
    if (typeof value === "number" && parentKey === "lineY")
      return value + dy;
    return value;
  }
  const result2 = {};
  for (const [key, child2] of Object.entries(value)) {
    if (key === "x" && typeof child2 === "number")
      result2[key] = child2 + dx;
    else if ((key === "y" || key === "top" || key === "bottom") && typeof child2 === "number")
      result2[key] = child2 + dy;
    else
      result2[key] = translateCoordinates(child2, dx, dy, key);
  }
  return result2;
}
function translatePoint(point, dx, dy) {
  return { x: point.x + dx, y: point.y + dy };
}
function placementKey(staffId, sourceId) {
  return `${staffId}\0${sourceId}`;
}
function unionBounds2(rects) {
  if (rects.length === 0)
    return { x: 0, y: 0, width: 0, height: 0 };
  const left = Math.min(...rects.map((rect) => rect.x));
  const top = Math.min(...rects.map((rect) => rect.y));
  const right = Math.max(...rects.map((rect) => rect.x + rect.width));
  const bottom = Math.max(...rects.map((rect) => rect.y + rect.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

// dist/layout/layout.js
var DEFAULT_OPTIONS3 = {
  mode: "continuous",
  justify: false,
  systemWidth: 720,
  pageWidth: 800,
  pageHeight: 1e3,
  marginX: 40,
  marginY: 40,
  staffGap: 42,
  systemGap: 64,
  measureGap: 8
};
function layoutScore(geometry, options = {}) {
  const resolved = { ...DEFAULT_OPTIONS3, ...options };
  const diagnostics = [];
  const measureCount = Math.max(0, ...geometry.staves.map((staff) => staff.measures.length));
  const expectedCount = geometry.staves[0]?.measures.length ?? 0;
  for (const staff of geometry.staves) {
    if (staff.measures.length !== expectedCount) {
      diagnostics.push({
        severity: "warning",
        code: "LAYOUT_MEASURE_COUNT_MISMATCH",
        message: `Staff ${staff.staffId} has ${staff.measures.length} measures; expected ${expectedCount}`
      });
    }
  }
  const columnWidths = measureColumns(geometry.staves, measureCount, resolved.measureGap);
  const systems = [];
  let measureStart = 0;
  let systemIndex = 0;
  while (measureStart < measureCount) {
    const measureEnd = chooseSystemEnd(columnWidths, measureStart, resolved.systemWidth);
    const system = makeSystem(geometry.staves, columnWidths, measureStart, measureEnd, systemIndex, 0, resolved);
    systems.push(system);
    if (measureEnd <= measureStart)
      break;
    measureStart = measureEnd;
    systemIndex += 1;
  }
  const paged = paginateSystems(systems, resolved, diagnostics);
  const pages = paged.pages;
  const positionedSystems = paged.systems;
  const bounds = pages.length > 0 ? unionBounds3(pages.map((page) => page.bounds)) : { x: 0, y: 0, width: 0, height: 0 };
  return {
    layout: {
      kind: "score-layout",
      mode: resolved.mode,
      bounds,
      systems: positionedSystems,
      pages
    },
    diagnostics
  };
}
function measureColumns(staves, count, gap) {
  return Array.from({ length: count }, (_, index) => {
    const width = Math.max(1, ...staves.map((staff) => staff.measures[index]?.bounds.width ?? 1));
    return width + (index === count - 1 ? 0 : gap);
  });
}
function chooseSystemEnd(columns, start, availableWidth) {
  let width = 0;
  let end = start;
  while (end < columns.length) {
    const next = columns[end] ?? 0;
    if (end > start && width + next > availableWidth)
      break;
    width += next;
    end += 1;
  }
  return end;
}
function makeSystem(staves, columns, start, end, systemIndex, pageIndex, options) {
  const contentWidth = columns.slice(start, end).reduce((sum, value) => sum + value, 0) - (end > start ? options.measureGap : 0);
  const width = Math.max(0, contentWidth);
  const staffHeight = Math.max(1, ...staves.map((staff) => staff.bounds.height));
  const height = staffHeight * Math.max(1, staves.length) + options.staffGap * Math.max(0, staves.length - 1);
  const originX = options.marginX;
  const originY = options.marginY;
  const layoutStaves = staves.map((staff, staffIndex) => {
    let x = originX;
    const y = originY + staffIndex * (staffHeight + options.staffGap);
    const measures = staff.measures.slice(start, end).map((measure, offset) => {
      const columnWidth = columns[start + offset] ?? measure.bounds.width;
      const bounds = { x, y, width: columnWidth - (offset === end - start - 1 ? 0 : options.measureGap), height: measure.bounds.height };
      x += columnWidth;
      return { sourceId: measure.sourceId, staffId: staff.staffId, measureIndex: start + offset, bounds };
    });
    return { staffId: staff.staffId, measures, bounds: { x: originX, y, width, height: staff.bounds.height } };
  });
  return {
    systemIndex,
    pageIndex,
    measureStart: start,
    measureEnd: end,
    bounds: { x: originX, y: originY, width, height },
    staves: layoutStaves
  };
}
function paginateSystems(systems, options, diagnostics) {
  if (systems.length === 0)
    return { systems: [], pages: [] };
  const usableHeight = Math.max(1, options.pageHeight - options.marginY * 2);
  const usableWidth = Math.max(1, options.pageWidth - options.marginX * 2);
  const positioned = [];
  const pageBuckets = [];
  let pageIndex = 0;
  let pageY = options.marginY;
  let pageSystems = [];
  if (options.systemGap < 0) {
    diagnostics.push({
      severity: "warning",
      code: "LAYOUT_SYSTEM_COLLISION",
      message: "Negative system gap can make adjacent systems overlap"
    });
  }
  for (const system of systems) {
    if (options.mode === "page" && system.bounds.width > usableWidth) {
      diagnostics.push({
        severity: "warning",
        code: "LAYOUT_SYSTEM_EXCEEDS_PAGE_WIDTH",
        message: `System ${system.systemIndex} is wider than the page's usable width`
      });
    }
    const systemHeight = system.bounds.height;
    const needsBreak = options.mode === "page" && pageSystems.length > 0 && pageY + systemHeight > options.pageHeight - options.marginY;
    if (needsBreak) {
      pageBuckets.push(pageSystems);
      pageIndex += 1;
      pageY = options.marginY;
      pageSystems = [];
    }
    if (options.mode === "page" && systemHeight > usableHeight) {
      diagnostics.push({
        severity: "warning",
        code: "LAYOUT_SYSTEM_EXCEEDS_PAGE",
        message: `System ${system.systemIndex} is taller than the page's usable height`
      });
    }
    const translated = translateSystem(system, pageIndex, pageY);
    positioned.push(translated);
    pageSystems.push(translated);
    pageY += systemHeight + options.systemGap;
  }
  if (pageSystems.length > 0)
    pageBuckets.push(pageSystems);
  if (options.mode === "continuous") {
    const all = positioned;
    const bounds = unionBounds3(all.map((system) => system.bounds));
    return {
      systems: all,
      pages: [{ pageIndex: 0, width: Math.max(options.pageWidth, bounds.width + options.marginX * 2), height: bounds.height + options.marginY * 2, bounds, systems: all }]
    };
  }
  const pages = pageBuckets.map((pageSystems2, index) => {
    const pageSystemsWithJustification = options.justify ? pageSystems2.map((system) => justifySystem(system, options.marginX, usableWidth)) : pageSystems2;
    const content = unionBounds3(pageSystemsWithJustification.map((system) => system.bounds));
    const bounds = { x: 0, y: 0, width: options.pageWidth, height: options.pageHeight };
    return { pageIndex: index, width: options.pageWidth, height: options.pageHeight, bounds, systems: pageSystemsWithJustification, content };
  }).map(({ content: _content, ...page }) => page);
  return { systems: pages.flatMap((page) => page.systems), pages };
}
function translateSystem(system, pageIndex, y) {
  const dy = y - system.bounds.y;
  const translateRect = (rect) => ({ ...rect, y: rect.y + dy });
  return {
    ...system,
    pageIndex,
    bounds: translateRect(system.bounds),
    staves: system.staves.map((staff) => ({
      ...staff,
      bounds: translateRect(staff.bounds),
      measures: staff.measures.map((measure) => ({ ...measure, bounds: translateRect(measure.bounds) }))
    }))
  };
}
function justifySystem(system, originX, targetWidth) {
  if (system.bounds.width <= 0 || Math.abs(system.bounds.width - targetWidth) < 1e-6)
    return system;
  const scale = targetWidth / system.bounds.width;
  const scaleRect = (rect) => ({
    ...rect,
    x: originX + (rect.x - system.bounds.x) * scale,
    width: rect.width * scale
  });
  return {
    ...system,
    bounds: { ...system.bounds, x: originX, width: targetWidth },
    staves: system.staves.map((staff) => ({
      ...staff,
      bounds: scaleRect(staff.bounds),
      measures: staff.measures.map((measure) => ({ ...measure, bounds: scaleRect(measure.bounds) }))
    }))
  };
}
function unionBounds3(rects) {
  if (rects.length === 0)
    return { x: 0, y: 0, width: 0, height: 0 };
  const left = Math.min(...rects.map((rect) => rect.x));
  const top = Math.min(...rects.map((rect) => rect.y));
  const right = Math.max(...rects.map((rect) => rect.x + rect.width));
  const bottom = Math.max(...rects.map((rect) => rect.y + rect.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

// node_modules/fflate/esm/browser.js
var u8 = Uint8Array;
var u162 = Uint16Array;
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
  var b = new u162(31);
  for (var i = 0; i < 31; ++i) {
    b[i] = start += 1 << eb[i - 1];
  }
  var r = new i32(b[30]);
  for (var i = 1; i < 30; ++i) {
    for (var j = b[i]; j < b[i + 1]; ++j) {
      r[j] = j - b[i] << 5 | i;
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
var rev = new u162(32768);
for (i = 0; i < 32768; ++i) {
  x = (i & 43690) >> 1 | (i & 21845) << 1;
  x = (x & 52428) >> 2 | (x & 13107) << 2;
  x = (x & 61680) >> 4 | (x & 3855) << 4;
  rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
}
var x;
var i;
var hMap = function(cd, mb, r) {
  var s = cd.length;
  var i = 0;
  var l = new u162(mb);
  for (; i < s; ++i) {
    if (cd[i])
      ++l[cd[i] - 1];
  }
  var le = new u162(mb);
  for (i = 1; i < mb; ++i) {
    le[i] = le[i - 1] + l[i - 1] << 1;
  }
  var co;
  if (r) {
    co = new u162(1 << mb);
    var rvb = 15 - mb;
    for (i = 0; i < s; ++i) {
      if (cd[i]) {
        var sv = i << 4 | cd[i];
        var r_1 = mb - cd[i];
        var v = le[cd[i] - 1]++ << r_1;
        for (var m = v | (1 << r_1) - 1; v <= m; ++v) {
          co[rev[v] >> rvb] = sv;
        }
      }
    }
  } else {
    co = new u162(s);
    for (i = 0; i < s; ++i) {
      if (cd[i]) {
        co[i] = rev[le[cd[i] - 1]++] >> 15 - cd[i];
      }
    }
  }
  return co;
};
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
  for (var i = 1; i < a.length; ++i) {
    if (a[i] > m)
      m = a[i];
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
        for (var i = 0; i < hcLen; ++i) {
          clt[clim[i]] = bits(dat, pos + i * 3, 7);
        }
        pos += hcLen * 3;
        var clb = max(clt), clbmsk = (1 << clb) - 1;
        var clm = hMap(clt, clb, 1);
        for (var i = 0; i < tl; ) {
          var r = clm[bits(dat, pos, clbmsk)];
          pos += r & 15;
          var s = r >> 4;
          if (s < 16) {
            ldt[i++] = s;
          } else {
            var c = 0, n = 0;
            if (s == 16)
              n = 3 + bits(dat, pos, 3), pos += 2, c = ldt[i - 1];
            else if (s == 17)
              n = 3 + bits(dat, pos, 7), pos += 3;
            else if (s == 18)
              n = 11 + bits(dat, pos, 127), pos += 7;
            while (n--)
              ldt[i++] = c;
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
          var i = sym - 257, b = fleb[i];
          add = bits(dat, pos, (1 << b) - 1) + fl[i];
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
var b2 = function(d, b) {
  return d[b] | d[b + 1] << 8;
};
var b4 = function(d, b) {
  return (d[b] | d[b + 1] << 8 | d[b + 2] << 16 | d[b + 3] << 24) >>> 0;
};
var b8 = function(d, b) {
  return b4(d, b) + b4(d, b + 4) * 4294967296;
};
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
var dutf8 = function(d) {
  for (var r = "", i = 0; ; ) {
    var c = d[i++];
    var eb = (c > 127) + (c > 223) + (c > 239);
    if (i + eb > d.length)
      return { s: r, r: slc(d, i - 1) };
    if (!eb)
      r += String.fromCharCode(c);
    else if (eb == 3) {
      c = ((c & 15) << 18 | (d[i++] & 63) << 12 | (d[i++] & 63) << 6 | d[i++] & 63) - 65536, r += String.fromCharCode(55296 | c >> 10, 56320 | c & 1023);
    } else if (eb & 1)
      r += String.fromCharCode((c & 31) << 6 | d[i++] & 63);
    else
      r += String.fromCharCode((c & 15) << 12 | (d[i++] & 63) << 6 | d[i++] & 63);
  }
};
function strFromU8(dat, latin1) {
  if (latin1) {
    var r = "";
    for (var i = 0; i < dat.length; i += 16384)
      r += String.fromCharCode.apply(null, dat.subarray(i, i + 16384));
    return r;
  } else if (td) {
    return td.decode(dat);
  } else {
    var _a2 = dutf8(dat), s = _a2.s, r = _a2.r;
    if (r.length)
      err(8);
    return s;
  }
}
var slzh = function(d, b) {
  return b + 30 + b2(d, b + 26) + b2(d, b + 28);
};
var zh = function(d, b, z) {
  var fnl = b2(d, b + 28), fn = strFromU8(d.subarray(b + 46, b + 46 + fnl), !(b2(d, b + 8) & 2048)), es = b + 46 + fnl, bs = b4(d, b + 20);
  var _a2 = z && bs == 4294967295 ? z64e(d, es) : [bs, b4(d, b + 24), b4(d, b + 42)], sc = _a2[0], su = _a2[1], off = _a2[2];
  return [b2(d, b + 10), sc, su, fn, es + b2(d, b + 30) + b2(d, b + 32), off];
};
var z64e = function(d, b) {
  for (; b2(d, b) != 1; b += 4 + b2(d, b + 2))
    ;
  return [b8(d, b + 12), b8(d, b + 4), b8(d, b + 20)];
};
function unzipSync(data, opts) {
  var files = {};
  var e = data.length - 22;
  for (; b4(data, e) != 101010256; --e) {
    if (!e || data.length - e > 65558)
      err(13);
  }
  ;
  var c = b2(data, e + 8);
  if (!c)
    return {};
  var o = b4(data, e + 16);
  var z = o == 4294967295 || c == 65535;
  if (z) {
    var ze = b4(data, e - 12);
    z = b4(data, ze) == 101075792;
    if (z) {
      c = b4(data, ze + 32);
      o = b4(data, ze + 48);
    }
  }
  var fltr = opts && opts.filter;
  for (var i = 0; i < c; ++i) {
    var _a2 = zh(data, o, z), c_2 = _a2[0], sc = _a2[1], su = _a2[2], fn = _a2[3], no = _a2[4], off = _a2[5], b = slzh(data, off);
    o = no;
    if (!fltr || fltr({
      name: fn,
      size: sc,
      originalSize: su,
      compression: c_2
    })) {
      if (!c_2)
        files[fn] = slc(data, b, b + sc);
      else if (c_2 == 8)
        files[fn] = inflateSync(data.subarray(b, b + sc), { out: new u8(su) });
      else
        err(14, "unknown compression type " + c_2);
    }
  }
  return files;
}

// dist/formats/zip.js
var DEFAULTS2 = {
  maxInputBytes: 16 * 1024 * 1024,
  maxExpandedBytes: 64 * 1024 * 1024,
  maxEntryBytes: 16 * 1024 * 1024,
  maxEntries: 256,
  maxCompressionRatio: 100,
  maxContainerDepth: 1
};
var HARD = {
  maxInputBytes: 32 * 1024 * 1024,
  maxExpandedBytes: 128 * 1024 * 1024,
  maxEntryBytes: 64 * 1024 * 1024,
  maxEntries: 4096,
  maxCompressionRatio: 1e3,
  maxContainerDepth: 1
};
var EOCD_SIGNATURE = 101010256;
var CENTRAL_SIGNATURE = 33639248;
var LOCAL_SIGNATURE = 67324752;
function inspectZipContainer(input, requested = {}) {
  const diagnostics = [];
  const limits = resolveZipLimits(requested);
  if (limits === null)
    return failure3("INVALID_FORMAT_LIMIT", "ZIP limits must be positive safe integers within the hard safety caps");
  if (input.byteLength > limits.maxInputBytes)
    return failure3("ZIP_INPUT_LIMIT_EXCEEDED", `ZIP input exceeds ${limits.maxInputBytes} bytes`);
  if (input.byteLength < 22)
    return failure3("MALFORMED_ZIP", "ZIP input is too short to contain an end-of-central-directory record");
  const view = new DataView(input.buffer, input.byteOffset, input.byteLength);
  const eocd = findEndOfCentralDirectory(view);
  if (eocd < 0)
    return failure3("MALFORMED_ZIP", "ZIP end-of-central-directory record was not found");
  const disk = view.getUint16(eocd + 4, true);
  const centralDisk = view.getUint16(eocd + 6, true);
  const diskEntries = view.getUint16(eocd + 8, true);
  const entryCount = view.getUint16(eocd + 10, true);
  const centralSize = view.getUint32(eocd + 12, true);
  const centralOffset = view.getUint32(eocd + 16, true);
  const commentLength = view.getUint16(eocd + 20, true);
  if (disk !== 0 || centralDisk !== 0 || diskEntries !== entryCount)
    return failure3("UNSUPPORTED_MULTIDISK_ZIP", "Multi-disk ZIP archives are not supported");
  if (entryCount === 65535 || centralSize === 4294967295 || centralOffset === 4294967295)
    return failure3("UNSUPPORTED_ZIP64", "ZIP64 archives are not supported by the bounded intake adapter");
  if (entryCount > limits.maxEntries)
    return failure3("ZIP_ENTRY_COUNT_LIMIT_EXCEEDED", `ZIP archive contains more than ${limits.maxEntries} entries`);
  if (eocd + 22 + commentLength !== input.byteLength)
    return failure3("MALFORMED_ZIP", "ZIP end record has an inconsistent comment length or trailing data");
  if (centralOffset + centralSize > eocd || centralOffset + centralSize > input.byteLength)
    return failure3("MALFORMED_ZIP", "ZIP central directory lies outside the archive bounds");
  let cursor = centralOffset;
  let totalExpanded = 0;
  const entries2 = [];
  const names = /* @__PURE__ */ new Set();
  const localRanges = [];
  for (let index = 0; index < entryCount; index += 1) {
    if (cursor + 46 > centralOffset + centralSize || view.getUint32(cursor, true) !== CENTRAL_SIGNATURE)
      return failure3("MALFORMED_ZIP", `ZIP central-directory entry ${index + 1} is malformed`);
    const madeBy = view.getUint16(cursor + 4, true);
    const flags = view.getUint16(cursor + 8, true);
    const method = view.getUint16(cursor + 10, true);
    const compressedBytes = view.getUint32(cursor + 20, true);
    const expandedBytes = view.getUint32(cursor + 24, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const entryCommentLength = view.getUint16(cursor + 32, true);
    const startDisk = view.getUint16(cursor + 34, true);
    const externalAttributes = view.getUint32(cursor + 38, true);
    const localOffset = view.getUint32(cursor + 42, true);
    const recordEnd = cursor + 46 + nameLength + extraLength + entryCommentLength;
    if (recordEnd > centralOffset + centralSize)
      return failure3("MALFORMED_ZIP", `ZIP central-directory entry ${index + 1} exceeds the declared directory bounds`);
    if (startDisk !== 0 || compressedBytes === 4294967295 || expandedBytes === 4294967295 || localOffset === 4294967295)
      return failure3("UNSUPPORTED_ZIP64", "ZIP64 member metadata is not supported");
    if ((flags & 1) !== 0)
      return failure3("ZIP_ENCRYPTED_ENTRY_UNSUPPORTED", "Encrypted ZIP entries are not supported");
    if ((flags & 64) !== 0)
      return failure3("ZIP_STRONG_ENCRYPTION_UNSUPPORTED", "Strongly encrypted ZIP entries are not supported");
    if (method !== 0 && method !== 8)
      return failure3("ZIP_COMPRESSION_UNSUPPORTED", `ZIP compression method ${method} is not supported`);
    if (expandedBytes > limits.maxEntryBytes)
      return failure3("ZIP_ENTRY_SIZE_LIMIT_EXCEEDED", `ZIP entry ${index + 1} exceeds ${limits.maxEntryBytes} expanded bytes`);
    totalExpanded += expandedBytes;
    if (!Number.isSafeInteger(totalExpanded) || totalExpanded > limits.maxExpandedBytes)
      return failure3("ZIP_EXPANDED_SIZE_LIMIT_EXCEEDED", `ZIP archive exceeds ${limits.maxExpandedBytes} expanded bytes`);
    if (expandedBytes > 0 && (compressedBytes === 0 || expandedBytes / compressedBytes > limits.maxCompressionRatio))
      return failure3("ZIP_COMPRESSION_RATIO_LIMIT_EXCEEDED", `ZIP entry ${index + 1} exceeds the configured compression-ratio limit`);
    const nameBytes = input.subarray(cursor + 46, cursor + 46 + nameLength);
    const decodedName = decodeEntryName(nameBytes, (flags & 2048) !== 0);
    if (decodedName === null)
      return failure3("ZIP_ENTRY_NAME_ENCODING_UNSUPPORTED", `ZIP entry ${index + 1} has an invalid or unsupported name encoding`);
    const normalized = validateEntryPath(decodedName);
    if (normalized === null)
      return failure3("ZIP_UNSAFE_ENTRY_PATH", `ZIP entry path is unsafe: ${decodedName}`);
    const collisionKey = normalized.toLowerCase();
    if (names.has(collisionKey))
      return failure3("ZIP_DUPLICATE_ENTRY_PATH", `ZIP archive contains duplicate or colliding normalized path ${normalized}`);
    names.add(collisionKey);
    const platform = madeBy >>> 8;
    const unixMode = externalAttributes >>> 16;
    if (platform === 3 && (unixMode & 61440) === 40960)
      return failure3("ZIP_SYMLINK_ENTRY_UNSUPPORTED", `ZIP symbolic-link entry is not supported: ${normalized}`);
    if (localOffset + 30 > centralOffset || view.getUint32(localOffset, true) !== LOCAL_SIGNATURE)
      return failure3("MALFORMED_ZIP", `ZIP local header for ${normalized} is missing or invalid`);
    const localFlags = view.getUint16(localOffset + 6, true);
    const localMethod = view.getUint16(localOffset + 8, true);
    const localNameLength = view.getUint16(localOffset + 26, true);
    const localExtraLength = view.getUint16(localOffset + 28, true);
    if (localMethod !== method || (localFlags & 2057) !== (flags & 2057))
      return failure3("MALFORMED_ZIP", `ZIP local and central metadata disagree for ${normalized}`);
    const localNameEnd = localOffset + 30 + localNameLength;
    const dataStart = localNameEnd + localExtraLength;
    const dataEnd = dataStart + compressedBytes;
    if (localNameEnd > centralOffset || dataStart > centralOffset || dataEnd > centralOffset || dataEnd > input.byteLength)
      return failure3("MALFORMED_ZIP", `ZIP payload bounds are invalid for ${normalized}`);
    const localName = decodeEntryName(input.subarray(localOffset + 30, localNameEnd), (localFlags & 2048) !== 0);
    if (localName !== decodedName)
      return failure3("MALFORMED_ZIP", `ZIP local and central names disagree for ${normalized}`);
    if (method === 0 && compressedBytes !== expandedBytes)
      return failure3("MALFORMED_ZIP", `Stored ZIP entry has inconsistent sizes: ${normalized}`);
    entries2.push({ path: normalized, compressedBytes, expandedBytes, compressionMethod: method });
    localRanges.push({ start: localOffset, end: dataEnd, path: normalized });
    cursor = recordEnd;
  }
  if (cursor !== centralOffset + centralSize)
    return failure3("MALFORMED_ZIP", "ZIP central-directory size does not match its entries");
  localRanges.sort((left, right) => left.start - right.start);
  for (let index = 1; index < localRanges.length; index += 1) {
    const previous = localRanges[index - 1];
    const current = localRanges[index];
    if (previous !== void 0 && current !== void 0 && current.start < previous.end)
      return failure3("MALFORMED_ZIP", `ZIP payloads overlap: ${previous.path} and ${current.path}`);
  }
  return { ok: true, entries: entries2, diagnostics };
  function failure3(code, message) {
    diagnostics.push({ severity: "error", code, message });
    return { ok: false, entries: [], diagnostics };
  }
}
function extractZipContainer(input, requested = {}) {
  const inspection = inspectZipContainer(input, requested);
  if (!inspection.ok)
    return { ok: false, entries: /* @__PURE__ */ new Map(), diagnostics: inspection.diagnostics };
  try {
    const decoded = unzipSync(input);
    const entries2 = /* @__PURE__ */ new Map();
    for (const summary of inspection.entries) {
      const bytes = decoded[summary.path];
      if (bytes === void 0)
        return extractionFailure("ZIP_MEMBER_MISSING", `ZIP member ${summary.path} was not decoded`);
      if (bytes.byteLength !== summary.expandedBytes)
        return extractionFailure("ZIP_MEMBER_SIZE_MISMATCH", `ZIP member ${summary.path} expanded to an unexpected size`);
      entries2.set(summary.path, bytes);
    }
    return { ok: true, entries: entries2, diagnostics: [] };
  } catch (error) {
    return extractionFailure("ZIP_DECOMPRESSION_FAILED", error instanceof Error ? error.message : "ZIP member decompression failed");
  }
  function extractionFailure(code, message) {
    return { ok: false, entries: /* @__PURE__ */ new Map(), diagnostics: [{ severity: "error", code, message }] };
  }
}
function resolveZipLimits(requested) {
  const values = {
    maxInputBytes: requested.maxInputBytes ?? DEFAULTS2.maxInputBytes,
    maxExpandedBytes: requested.maxExpandedBytes ?? DEFAULTS2.maxExpandedBytes,
    maxEntryBytes: requested.maxEntryBytes ?? DEFAULTS2.maxEntryBytes,
    maxEntries: requested.maxEntries ?? DEFAULTS2.maxEntries,
    maxCompressionRatio: requested.maxCompressionRatio ?? DEFAULTS2.maxCompressionRatio,
    maxContainerDepth: requested.maxContainerDepth ?? DEFAULTS2.maxContainerDepth
  };
  for (const key of ["maxInputBytes", "maxExpandedBytes", "maxEntryBytes", "maxEntries", "maxContainerDepth"]) {
    const value = values[key];
    if (!Number.isSafeInteger(value) || value <= 0 || value > HARD[key])
      return null;
  }
  if (!Number.isFinite(values.maxCompressionRatio) || values.maxCompressionRatio <= 0 || values.maxCompressionRatio > HARD.maxCompressionRatio)
    return null;
  return values;
}
function findEndOfCentralDirectory(view) {
  const minimum = Math.max(0, view.byteLength - 22 - 65535);
  for (let offset = view.byteLength - 22; offset >= minimum; offset -= 1) {
    if (view.getUint32(offset, true) === EOCD_SIGNATURE && offset + 22 + view.getUint16(offset + 20, true) === view.byteLength)
      return offset;
  }
  return -1;
}
function decodeEntryName(bytes, utf8) {
  if (!utf8 && bytes.some((byte) => byte > 127))
    return null;
  try {
    return new TextDecoder(utf8 ? "utf-8" : "ascii", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}
function validateEntryPath(path) {
  if (path.length === 0 || path.includes("\\") || path.includes("\0") || path.startsWith("/") || /^[A-Za-z]:/.test(path))
    return null;
  const segments = path.normalize("NFC").split("/");
  if (segments[segments.length - 1] === "")
    segments.pop();
  if (segments.length === 0 || segments.some((segment) => segment.length === 0 || segment === "." || segment === ".."))
    return null;
  return segments.join("/");
}

// dist/formats/registry.js
var entries = [
  {
    formatId: "musicxml",
    displayName: "MusicXML score-partwise",
    extensions: [".xml", ".musicxml"],
    mediaTypes: ["application/vnd.recordare.musicxml+xml", "application/vnd.recordare.musicxml"],
    status: "supported-subset",
    import: true,
    export: true,
    fidelityClass: "bounded-semantic",
    adapterVersion: "1",
    supportedFields: ["parts", "staves", "measures", "voices", "notes", "rests", "chords", "pitch", "duration", "meter", "clef", "key", "tempo", "supported directions and notations"],
    knownLosses: ["unsupported MusicXML elements", "page engraving and application-specific metadata"],
    fixturePaths: ["test/fixtures/phase-1-subset.musicxml", "test/fixtures/phase-3-multipart.musicxml"],
    verificationCommand: "npm run verify"
  },
  {
    formatId: "musicxml-container",
    displayName: "Compressed MusicXML package",
    extensions: [".mxl"],
    mediaTypes: ["application/vnd.recordare.musicxml"],
    status: "supported-subset",
    import: true,
    export: false,
    fidelityClass: "bounded-semantic",
    adapterVersion: "1",
    supportedFields: ["bounded ZIP container", "META-INF/container.xml rootfile selection", "MusicXML score-partwise semantic subset"],
    knownLosses: ["package metadata and non-score resources", "multiple eligible rootfiles", "MusicXML fields outside the canonical subset"],
    fixturePaths: ["test/fixtures/format-phase-d-mxl.mxl"],
    verificationCommand: "npm run verify"
  },
  {
    formatId: "musescore-xml",
    displayName: "MuseScore native XML",
    extensions: [".mscx"],
    mediaTypes: ["application/vnd.musescore.score"],
    status: "supported-subset",
    import: true,
    export: false,
    fidelityClass: "bounded-semantic",
    adapterVersion: "1",
    supportedFields: ["score title", "parts", "single-staff measures", "voices", "notes", "rests", "chords", "MIDI pitch", "durationType", "dots", "bounded tuplets", "clef", "key signature", "time signature"],
    knownLosses: ["MuseScore playback/layout metadata", "lyrics, dynamics, repeats, and techniques", "MuseScore version-specific fields outside the bounded subset"],
    fixturePaths: ["test/fixtures/format-phase-b-mscx.mscx", "test/fixtures/format-phase-e-mscx-tuplet.mscx"],
    verificationCommand: "npm run verify"
  },
  {
    formatId: "musescore-package",
    displayName: "MuseScore compressed package",
    extensions: [".mscz"],
    mediaTypes: ["application/vnd.musescore.score"],
    status: "supported-subset",
    import: true,
    export: false,
    fidelityClass: "bounded-semantic",
    adapterVersion: "1",
    supportedFields: ["bounded ZIP container", "exactly one MSCX score payload", "bounded MSCX semantic subset"],
    knownLosses: ["package metadata, resources, and non-score members", "multiple MSCX payloads", "MuseScore fields outside the bounded MSCX subset"],
    fixturePaths: ["test/fixtures/format-phase-c-mscz.mscz"],
    verificationCommand: "npm run verify"
  },
  {
    formatId: "midi",
    displayName: "Standard MIDI File",
    extensions: [".mid", ".midi"],
    mediaTypes: ["audio/midi", "audio/x-midi"],
    status: "supported-subset",
    import: true,
    export: true,
    fidelityClass: "event-timing",
    adapterVersion: "1",
    supportedFields: ["SMF format 0/1", "PPQ division", "tempo meta events", "pitched note-on/note-off durations", "MIDI channel grouping", "bounded channel-10 percussion note mapping", "track-name part/staff labels"],
    knownLosses: ["additional staves", "unsupported percussion note numbers", "unsupported meta events", "controllers/programs", "arbitrary quantization", "page engraving, lyrics, voices, and editorial layout"],
    fixturePaths: ["test/fixtures/format-phase-f-midi.mid"],
    verificationCommand: "npm run verify"
  },
  {
    formatId: "mei",
    displayName: "Music Encoding Initiative",
    extensions: [".mei"],
    mediaTypes: ["application/mei+xml"],
    status: "deferred",
    import: false,
    export: false,
    fidelityClass: "bounded-semantic",
    adapterVersion: null,
    supportedFields: [],
    knownLosses: ["MEI-to-score semantic subset is not implemented"],
    fixturePaths: [],
    verificationCommand: "npm run verify"
  },
  {
    formatId: "abc",
    displayName: "ABC notation",
    extensions: [".abc"],
    mediaTypes: ["text/vnd.abc"],
    status: "deferred",
    import: false,
    export: false,
    fidelityClass: "bounded-semantic",
    adapterVersion: null,
    supportedFields: [],
    knownLosses: ["ABC semantic parser and writer are not implemented"],
    fixturePaths: [],
    verificationCommand: "npm run verify"
  },
  {
    formatId: "guitar-pro",
    displayName: "Guitar Pro family",
    extensions: [".gp", ".gpx"],
    mediaTypes: [],
    status: "deferred",
    import: false,
    export: false,
    fidelityClass: "bounded-semantic",
    adapterVersion: null,
    supportedFields: [],
    knownLosses: ["parser specification, license, security, and fixture provenance review pending"],
    fixturePaths: [],
    verificationCommand: "npm run verify"
  },
  {
    formatId: "capella",
    displayName: "Capella family",
    extensions: [".cap", ".capx"],
    mediaTypes: [],
    status: "deferred",
    import: false,
    export: false,
    fidelityClass: "bounded-semantic",
    adapterVersion: null,
    supportedFields: [],
    knownLosses: ["parser specification, license, security, and fixture provenance review pending"],
    fixturePaths: [],
    verificationCommand: "npm run verify"
  },
  {
    formatId: "lilypond",
    displayName: "LilyPond source",
    extensions: [".ly"],
    mediaTypes: ["text/x-lilypond"],
    status: "deferred",
    import: false,
    export: false,
    fidelityClass: "bounded-semantic",
    adapterVersion: null,
    supportedFields: [],
    knownLosses: ["safe bounded source parser is not implemented; source execution is never supported"],
    fixturePaths: [],
    verificationCommand: "npm run verify"
  },
  {
    formatId: "pdf",
    displayName: "PDF score reference",
    extensions: [".pdf"],
    mediaTypes: ["application/pdf"],
    status: "reference-only",
    import: false,
    export: false,
    fidelityClass: "reference-reconstruction",
    adapterVersion: null,
    supportedFields: [],
    knownLosses: ["PDF is not parsed as an editable notation document; OMR is not implemented"],
    fixturePaths: [],
    verificationCommand: "npm run verify"
  },
  {
    formatId: "score-image",
    displayName: "Score image reference",
    extensions: [".png", ".jpg", ".jpeg", ".tif", ".tiff", ".svg"],
    mediaTypes: ["image/png", "image/jpeg", "image/tiff", "image/svg+xml"],
    status: "reference-only",
    import: false,
    export: false,
    fidelityClass: "reference-reconstruction",
    adapterVersion: null,
    supportedFields: [],
    knownLosses: ["images are not parsed as editable notation; OMR is not implemented"],
    fixturePaths: [],
    verificationCommand: "npm run verify"
  },
  {
    formatId: "audio",
    displayName: "Audio reference",
    extensions: [".wav", ".aiff", ".flac", ".mp3", ".m4a", ".ogg"],
    mediaTypes: ["audio/wav", "audio/aiff", "audio/flac", "audio/mpeg", "audio/mp4", "audio/ogg"],
    status: "reference-only",
    import: false,
    export: false,
    fidelityClass: "reference-reconstruction",
    adapterVersion: null,
    supportedFields: [],
    knownLosses: ["audio transcription is not implemented; no exact notation is inferred"],
    fixturePaths: [],
    verificationCommand: "npm run verify"
  },
  {
    formatId: "video",
    displayName: "Video reference",
    extensions: [".mp4", ".mov", ".mkv", ".webm"],
    mediaTypes: ["video/mp4", "video/quicktime", "video/x-matroska", "video/webm"],
    status: "reference-only",
    import: false,
    export: false,
    fidelityClass: "reference-reconstruction",
    adapterVersion: null,
    supportedFields: [],
    knownLosses: ["vision/audio reconstruction is not implemented; frame/time provenance is required"],
    fixturePaths: [],
    verificationCommand: "npm run verify"
  }
];
var capabilities = Object.freeze(entries.map((entry) => Object.freeze({
  ...entry,
  extensions: Object.freeze([...entry.extensions]),
  mediaTypes: Object.freeze([...entry.mediaTypes]),
  supportedFields: Object.freeze([...entry.supportedFields]),
  knownLosses: Object.freeze([...entry.knownLosses]),
  fixturePaths: Object.freeze([...entry.fixturePaths])
})));
function listSupportedFormats() {
  return capabilities.filter((capability) => capability.status === "supported-subset" && (capability.import || capability.export));
}
function listFormatCapabilities() {
  return capabilities;
}
function getFormatCapability(formatId) {
  const capability = capabilities.find((candidate) => candidate.formatId === formatId);
  if (capability === void 0)
    throw new Error(`Missing canonical format registry entry: ${formatId}`);
  return capability;
}

// dist/formats/detect.js
var MAX_SNIFF_BYTES = 16 * 1024 * 1024;
var MAX_TEXT_PREFIX = 64 * 1024;
function detectMusicFormat(input, options = {}) {
  const diagnostics = [];
  const evidence = [];
  const bytes = inputBytes(input, options.maxInputBytes ?? MAX_SNIFF_BYTES);
  if (bytes === null)
    return result(null, "unknown", [], evidence, [{ severity: "error", code: "FORMAT_INPUT_LIMIT_EXCEEDED", message: "Input exceeds the format-detection byte limit" }]);
  if (bytes.byteLength === 0)
    return result(null, "unknown", [], evidence, [{ severity: "error", code: "EMPTY_FORMAT_INPUT", message: "Cannot identify an empty input" }]);
  const extensionId = formatIdForExtension(options.fileName);
  if (extensionId !== null)
    evidence.push({ kind: "extension", value: extensionOf(options.fileName), strength: "weak" });
  const mediaId = formatIdForMediaType(options.declaredMediaType);
  if (mediaId !== null)
    evidence.push({ kind: "declared-media-type", value: options.declaredMediaType ?? "", strength: "weak" });
  let formatId = null;
  let containerId = "plain-text";
  let candidates = [];
  if (startsWith(bytes, [77, 84, 104, 100])) {
    formatId = "midi";
    containerId = "midi-smf";
    candidates = [formatId];
    evidence.push({ kind: "signature", value: "MThd", strength: "strong" });
  } else if (isZipSignature(bytes)) {
    containerId = "zip";
    evidence.push({ kind: "signature", value: "PK ZIP local/end record", strength: "strong" });
    const inspection = inspectZipContainer(bytes, options);
    if (!inspection.ok)
      return result(null, "zip", [], evidence, inspection.diagnostics);
    const lowerNames = inspection.entries.map(({ path }) => path.toLowerCase());
    const mscxEntries = lowerNames.filter((path) => path.endsWith(".mscx"));
    if (mscxEntries.length === 1)
      candidates.push("musescore-package");
    if (lowerNames.includes("meta-inf/container.xml"))
      candidates.push("musicxml-container");
    if (candidates.length === 1) {
      formatId = candidates[0] ?? null;
      evidence.push({ kind: "structure", value: `ZIP member names identify the ${formatId} package family`, strength: "strong" });
    } else if (candidates.length > 0) {
      diagnostics.push({ severity: "warning", code: "FORMAT_DETECTION_AMBIGUOUS", message: "ZIP package has structural indicators for multiple music formats" });
    } else {
      diagnostics.push({ severity: "warning", code: "FORMAT_DETECTION_AMBIGUOUS", message: "ZIP signature is valid but its members do not identify a supported score package" });
    }
  } else {
    containerId = "plain-text";
    const text3 = decodeTextPrefix(bytes);
    if (text3 === null) {
      return result(null, containerId, [], evidence, [{ severity: "error", code: "UNSUPPORTED_TEXT_ENCODING", message: "Text format detection supports UTF-8 input only; the byte sequence is not valid UTF-8" }]);
    }
    const root = findXmlRoot(text3);
    if (/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(text3)) {
      diagnostics.push({ severity: "error", code: "XML_DTD_FORBIDDEN", message: "XML DTD and entity declarations are disabled for untrusted score input" });
      return result(null, containerId, [], evidence, diagnostics);
    }
    if (root === "score-partwise") {
      formatId = "musicxml";
      candidates = [formatId];
      evidence.push({ kind: "structure", value: "XML score-partwise root", strength: "strong" });
    } else if (root === "museScore") {
      formatId = "musescore-xml";
      candidates = [formatId];
      evidence.push({ kind: "structure", value: "XML museScore root", strength: "strong" });
    } else if (root === "mei") {
      formatId = "mei";
      candidates = [formatId];
      evidence.push({ kind: "structure", value: "XML mei root", strength: "strong" });
    } else if (looksLikeAbc(text3)) {
      formatId = "abc";
      candidates = [formatId];
      evidence.push({ kind: "structure", value: "ABC reference fields and key header", strength: "strong" });
    } else if (looksLikeLilypond(text3)) {
      formatId = "lilypond";
      candidates = [formatId];
      evidence.push({ kind: "structure", value: "LilyPond source directive", strength: "strong" });
    }
  }
  if (formatId !== null) {
    if (extensionId !== null && extensionId !== formatId && !isContainerAlias(formatId, extensionId)) {
      diagnostics.push({ severity: "warning", code: "FORMAT_HINT_MISMATCH", message: `File extension ${extensionOf(options.fileName)} suggests ${extensionId}, but content identifies ${formatId}` });
    }
    if (mediaId !== null && mediaId !== formatId && !isContainerAlias(formatId, mediaId)) {
      diagnostics.push({ severity: "warning", code: "FORMAT_MEDIA_TYPE_MISMATCH", message: `Declared media type suggests ${mediaId}, but content identifies ${formatId}` });
    }
  } else if (candidates.length === 0 && !diagnostics.some(({ code }) => code === "FORMAT_DETECTION_AMBIGUOUS")) {
    if (extensionId !== null || mediaId !== null)
      diagnostics.push({ severity: "warning", code: "FORMAT_HINT_UNVERIFIED", message: "A filename extension or media type was supplied, but input content does not verify a known format" });
    else
      diagnostics.push({ severity: "warning", code: "UNSUPPORTED_FILE_FORMAT", message: "Input content does not match a recognized music format signature" });
  }
  return result(formatId, containerId, candidates, evidence, diagnostics);
}
function inputBytes(input, maxBytes) {
  if (!Number.isSafeInteger(maxBytes) || maxBytes <= 0 || maxBytes > MAX_SNIFF_BYTES)
    return null;
  if (input instanceof Uint8Array)
    return input.byteLength <= maxBytes ? input : null;
  if (input.length > maxBytes)
    return null;
  const bytes = new TextEncoder().encode(input);
  return bytes.byteLength <= maxBytes ? bytes : null;
}
function decodeTextPrefix(bytes) {
  const prefix = bytes.subarray(0, Math.min(bytes.byteLength, MAX_TEXT_PREFIX));
  let start = 0;
  if (prefix.length >= 3 && prefix[0] === 239 && prefix[1] === 187 && prefix[2] === 191)
    start = 3;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(prefix.subarray(start), { stream: true });
  } catch {
    return null;
  }
}
function findXmlRoot(source) {
  const withoutProlog = source.replace(/^\uFEFF?\s*(?:<\?xml[\s\S]*?\?>\s*)?(?:<!--[\s\S]*?-->\s*)*/, "");
  if (/^<!DOCTYPE\b/i.test(withoutProlog)) {
    const doctypeRoot = /^<!DOCTYPE\s+([A-Za-z_][\w.:-]*)\b/i.exec(withoutProlog)?.[1];
    if (doctypeRoot !== void 0)
      return doctypeRoot.split(":").pop() ?? doctypeRoot;
  }
  const match = /^<([A-Za-z_][\w.:-]*)\b/.exec(withoutProlog);
  if (match?.[1] === void 0)
    return null;
  const qualifiedNameParts = match[1].split(":");
  const name = qualifiedNameParts[qualifiedNameParts.length - 1] ?? match[1];
  return name;
}
function looksLikeAbc(source) {
  const lines = source.replace(/^\uFEFF/, "").split(/\r?\n/).slice(0, 40).map((line) => line.trim());
  const reference = lines.findIndex((line) => /^X:\s*\d+\s*$/.test(line));
  const key = lines.findIndex((line) => /^K:\s*[^\s%]+/.test(line));
  return reference >= 0 && key > reference && lines.slice(key + 1).some((line) => /[A-Ga-gzZ|]/.test(line));
}
function looksLikeLilypond(source) {
  return /(?:^|\n)\s*\\version\s+"[^"]+"/.test(source) || /(?:^|\n)\s*\\score\s*\{/.test(source);
}
function formatIdForExtension(fileName) {
  const extension = extensionOf(fileName);
  if (extension.length === 0)
    return null;
  for (const format2 of listFormatCapabilities())
    if (format2.extensions.includes(extension))
      return format2.formatId;
  return null;
}
function formatIdForMediaType(mediaType) {
  if (mediaType === void 0)
    return null;
  const base = mediaType.split(";", 1)[0]?.trim().toLowerCase();
  if (base === void 0)
    return null;
  for (const format2 of listFormatCapabilities())
    if (format2.mediaTypes.some((candidate) => candidate.toLowerCase() === base))
      return format2.formatId;
  return null;
}
function extensionOf(fileName) {
  if (fileName === void 0)
    return "";
  const pathParts = fileName.split(/[\\/]/);
  const name = pathParts[pathParts.length - 1] ?? fileName;
  const index = name.lastIndexOf(".");
  return index < 0 ? "" : name.slice(index).toLowerCase();
}
function isZipSignature(bytes) {
  return bytes.length >= 4 && bytes[0] === 80 && bytes[1] === 75 && (bytes[2] === 3 && bytes[3] === 4 || bytes[2] === 5 && bytes[3] === 6 || bytes[2] === 7 && bytes[3] === 8);
}
function startsWith(bytes, signature) {
  return signature.every((byte, index) => bytes[index] === byte);
}
function isContainerAlias(actual, hinted) {
  return actual === "musescore-package" && hinted === "musescore-xml" || actual === "musicxml-container" && hinted === "musicxml";
}
function result(formatId, containerId, candidates, evidence, diagnostics) {
  return { formatId, containerId, candidates, evidence, diagnostics };
}

// dist/import/midi.js
var percussionNotes = [
  { note: 36, id: "midi-kick", name: "Bass Drum 1", displayStep: "C", displayOctave: 4 },
  { note: 38, id: "midi-snare", name: "Snare", displayStep: "E", displayOctave: 5 },
  { note: 42, id: "midi-closed-hi-hat", name: "Closed Hi-Hat", displayStep: "G", displayOctave: 5 },
  { note: 45, id: "midi-low-tom", name: "Low Tom", displayStep: "D", displayOctave: 5 },
  { note: 46, id: "midi-open-hi-hat", name: "Open Hi-Hat", displayStep: "A", displayOctave: 5 },
  { note: 49, id: "midi-crash", name: "Crash Cymbal", displayStep: "C", displayOctave: 6 },
  { note: 50, id: "midi-high-tom", name: "High Tom", displayStep: "F", displayOctave: 5 },
  { note: 51, id: "midi-ride", name: "Ride Cymbal", displayStep: "D", displayOctave: 6 },
  { note: 54, id: "midi-tambourine", name: "Tambourine", displayStep: "F", displayOctave: 6 },
  { note: 56, id: "midi-cowbell", name: "Cowbell", displayStep: "E", displayOctave: 6 },
  { note: 81, id: "midi-triangle", name: "Triangle", displayStep: "A", displayOctave: 6 }
];
function parseMidi(input, maxEvents = 1e5) {
  const diagnostics = [];
  if (input.byteLength < 14 || text2(input, 0, 4) !== "MThd")
    return failure2("MIDI_HEADER_INVALID", "MIDI input must begin with an MThd header", diagnostics);
  const headerLength = u322(input, 4);
  if (headerLength !== 6 || input.byteLength < 14 + headerLength)
    return failure2("MIDI_HEADER_INVALID", "MIDI header length must be exactly 6 bytes", diagnostics);
  const format2 = u163(input, 8);
  const trackCount = u163(input, 10);
  const division = u163(input, 12);
  if (format2 > 1 || trackCount === 0 || (division & 32768) !== 0 || division === 0)
    return failure2("MIDI_HEADER_UNSUPPORTED", "Only format 0/1 MIDI with positive PPQ division is supported", diagnostics);
  let offset = 14;
  const notes = [];
  const tempos = /* @__PURE__ */ new Map();
  const channels = /* @__PURE__ */ new Set();
  const channelNames = /* @__PURE__ */ new Map();
  for (let track = 0; track < trackCount; track += 1) {
    if (offset + 8 > input.byteLength || text2(input, offset, 4) !== "MTrk")
      return failure2("MIDI_TRACK_INVALID", `MIDI track ${track + 1} header is invalid`, diagnostics);
    const length = u322(input, offset + 4);
    const start = offset + 8;
    const end = start + length;
    if (end > input.byteLength)
      return failure2("MIDI_TRACK_TRUNCATED", `MIDI track ${track + 1} exceeds the input bounds`, diagnostics);
    parseTrack(input.subarray(start, end), track, notes, tempos, channels, channelNames, diagnostics, maxEvents);
    if (diagnostics.some(({ severity }) => severity === "error"))
      return { document: null, diagnostics };
    offset = end;
  }
  if (notes.length === 0)
    return failure2("MIDI_NO_PITCHED_NOTES", "MIDI input contains no closed pitched note events", diagnostics);
  const maxTick = Math.max(...notes.map(({ end }) => end));
  const measureTicks = 4 * division;
  const measureCount = Math.max(1, Math.ceil(maxTick / measureTicks));
  const sortedTempos = [...tempos.entries()].sort(([left], [right]) => left - right);
  for (const [tick] of sortedTempos) {
    if (tick % measureTicks !== 0) {
      diagnostics.push({ severity: "warning", code: "MIDI_TEMPO_CHANGE_MID_MEASURE", message: `MIDI tempo change at tick ${tick} is not representable by the measure-level tempo model` });
    }
  }
  const parts = [];
  for (const channel of [...channels].sort((a, b) => a - b)) {
    const channelNotes = notes.filter((note) => note.channel === channel);
    const percussion = channel === 9;
    const partName2 = channelNames.get(channel) ?? (percussion ? "MIDI Percussion" : `MIDI channel ${channel + 1}`);
    const supportedPercussion = new Map(percussionNotes.map((entry) => [entry.note, entry]));
    const measures = Array.from({ length: measureCount }, (_, index) => {
      const tempo = tempoAtTick(sortedTempos, index * measureTicks);
      const measure = {
        id: `midi-part-${channel + 1}-measure-${index + 1}`,
        number: index + 1,
        meter: { beats: 4, beatUnit: 4 },
        clef: percussion ? { sign: "percussion", line: 2 } : { sign: "G", line: 2 },
        keySignature: percussion ? { fifths: 0, mode: "none" } : { fifths: 0, mode: "major" },
        voices: [{ id: `midi-channel-${channel + 1}-measure-${index + 1}-voice`, events: [] }]
      };
      return tempo === void 0 ? measure : { ...measure, tempo };
    });
    for (const note of channelNotes) {
      const measureIndex = Math.floor(note.start / measureTicks);
      const measure = measures[measureIndex];
      if (measure === void 0 || note.end > (measureIndex + 1) * measureTicks) {
        diagnostics.push({ severity: "warning", code: "MIDI_NOTE_CROSSES_MEASURE", message: `MIDI note ${note.note} crosses the bounded 4/4 measure boundary and was omitted` });
        continue;
      }
      const percussionNote = percussion ? supportedPercussion.get(note.note) : void 0;
      if (percussion && percussionNote === void 0) {
        diagnostics.push({ severity: "warning", code: "UNSUPPORTED_MIDI_PERCUSSION_NOTE", message: `MIDI percussion note ${note.note} has no bounded canonical mapping and was omitted` });
        continue;
      }
      const event = percussion ? { kind: "unpitched", id: `midi-ch${channel + 1}-note-${note.start}-${note.note}`, onsetPosition: timingPosition(note.start % measureTicks, measureTicks), duration: duration(note.end - note.start, 4 * division), displayStep: percussionNote.displayStep, displayOctave: percussionNote.displayOctave, instrumentId: percussionNote.id } : { kind: "note", id: `midi-ch${channel + 1}-note-${note.start}-${note.note}`, onsetPosition: timingPosition(note.start % measureTicks, measureTicks), duration: duration(note.end - note.start, 4 * division), pitch: midiPitch(note.note) };
      measure.voices[0].events.push(event);
    }
    const instrumentDeclarations = percussion ? percussionNotes.map(({ id, name }) => ({ id, name })) : void 0;
    parts.push({ id: `midi-part-${channel + 1}`, name: partName2, staves: [{ id: `midi-part-${channel + 1}-staff-1`, name: partName2, measures }], ...instrumentDeclarations === void 0 ? {} : { instrumentDeclarations } });
  }
  if (parts.length === 0)
    return failure2("MIDI_NO_SUPPORTED_CHANNELS", "MIDI input contains no supported pitched channels", diagnostics);
  const document = { schemaVersion: 1, id: "midi-score", title: "MIDI Import", parts };
  diagnostics.push(...validateScore(document));
  return { document: diagnostics.some(({ severity }) => severity === "error") ? null : document, diagnostics };
}
function parseTrack(bytes, track, notes, tempos, channels, channelNames, diagnostics, maxEvents) {
  let offset = 0;
  let tick = 0;
  let running = 0;
  let trackName;
  const trackChannels = /* @__PURE__ */ new Set();
  const active = /* @__PURE__ */ new Map();
  let eventCount = 0;
  while (offset < bytes.length) {
    const delta = readVlq(bytes, offset);
    if (delta === null) {
      diagnostics.push({ severity: "error", code: "MIDI_DELTA_INVALID", message: `MIDI track ${track + 1} contains an invalid delta-time` });
      return;
    }
    tick += delta.value;
    offset = delta.next;
    if (offset >= bytes.length)
      break;
    let status = bytes[offset];
    if (status < 128) {
      if (running === 0) {
        diagnostics.push({ severity: "error", code: "MIDI_RUNNING_STATUS_INVALID", message: `MIDI track ${track + 1} uses running status before a channel event` });
        return;
      }
      status = running;
    } else
      offset += 1;
    eventCount += 1;
    if (eventCount > maxEvents) {
      diagnostics.push({ severity: "error", code: "MIDI_EVENT_LIMIT_EXCEEDED", message: `MIDI track ${track + 1} exceeds the event limit` });
      return;
    }
    if (status === 255) {
      if (offset >= bytes.length)
        return;
      const type = bytes[offset++];
      const size = readVlq(bytes, offset);
      if (size === null || size.next + size.value > bytes.length) {
        diagnostics.push({ severity: "error", code: "MIDI_META_TRUNCATED", message: `MIDI track ${track + 1} meta event is truncated` });
        return;
      }
      if (type === 3 && size.value > 0) {
        try {
          const value = new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(size.next, size.next + size.value)).trim();
          if (value.length > 0)
            trackName = value;
        } catch {
          diagnostics.push({ severity: "warning", code: "MIDI_TRACK_NAME_INVALID", message: `MIDI track ${track + 1} name is not valid UTF-8 and was ignored` });
        }
      } else if (type === 81 && size.value === 3) {
        const us = bytes[size.next] << 16 | bytes[size.next + 1] << 8 | bytes[size.next + 2];
        tempos.set(tick, { beatsPerMinute: 6e7 / us, beatUnit: 4 });
      } else if (type !== 47) {
        diagnostics.push({ severity: "warning", code: "MIDI_META_UNSUPPORTED", message: `MIDI meta event 0x${type.toString(16).padStart(2, "0")} on track ${track + 1} was ignored` });
      }
      offset = size.next + size.value;
      continue;
    }
    if (status === 240 || status === 247) {
      const size = readVlq(bytes, offset);
      if (size === null || size.next + size.value > bytes.length)
        return;
      offset = size.next + size.value;
      continue;
    }
    const kind = status & 240;
    const channel = status & 15;
    const dataLength = kind === 192 || kind === 208 ? 1 : 2;
    if (offset + dataLength > bytes.length) {
      diagnostics.push({ severity: "error", code: "MIDI_EVENT_TRUNCATED", message: `MIDI track ${track + 1} channel event is truncated` });
      return;
    }
    const first = bytes[offset++];
    const second = dataLength === 2 ? bytes[offset++] : 0;
    if (kind >= 128 && kind <= 224)
      running = status;
    if (kind === 144 && second > 0) {
      const key = `${channel}:${first}`;
      const open = active.get(key);
      if (open !== void 0) {
        diagnostics.push({ severity: "warning", code: "MIDI_OVERLAPPING_NOTE", message: `MIDI note ${first} on channel ${channel + 1} overlaps its previous open note` });
        if (tick > open.start)
          notes.push({ ...open, end: tick });
        active.delete(key);
      }
      active.set(key, { channel, note: first, start: tick });
      channels.add(channel);
      trackChannels.add(channel);
    } else if (kind === 128 || kind === 144 && second === 0) {
      const key = `${channel}:${first}`;
      const open = active.get(key);
      if (open !== void 0) {
        notes.push({ ...open, end: tick });
        active.delete(key);
        channels.add(channel);
        trackChannels.add(channel);
      }
    }
  }
  for (const open of active.values())
    diagnostics.push({ severity: "warning", code: "MIDI_UNCLOSED_NOTE", message: `MIDI note ${open.note} on channel ${open.channel + 1} has no note-off and was omitted` });
  if (trackName !== void 0) {
    for (const channel of trackChannels)
      if (!channelNames.has(channel))
        channelNames.set(channel, trackName);
  }
}
function tempoAtTick(entries2, tick) {
  let selected;
  for (const [tempoTick, tempo] of entries2) {
    if (tempoTick > tick)
      break;
    selected = tempo;
  }
  return selected;
}
function midiPitch(value) {
  const names = [["C", 0], ["C", 1], ["D", 0], ["D", 1], ["E", 0], ["F", 0], ["F", 1], ["G", 0], ["G", 1], ["A", 0], ["A", 1], ["B", 0]];
  const [step, alter] = names[value % 12];
  return { step, alter, octave: Math.floor(value / 12) - 1 };
}
function readVlq(bytes, start) {
  let value = 0;
  let offset = start;
  for (let count = 0; count < 4; count += 1) {
    if (offset >= bytes.length)
      return null;
    const byte = bytes[offset++];
    value = value * 128 + (byte & 127);
    if ((byte & 128) === 0)
      return { value, next: offset };
  }
  return null;
}
function u163(bytes, offset) {
  return bytes[offset] << 8 | bytes[offset + 1];
}
function u322(bytes, offset) {
  return bytes[offset] * 16777216 + (bytes[offset + 1] << 16) + (bytes[offset + 2] << 8) + bytes[offset + 3];
}
function text2(bytes, offset, length) {
  return String.fromCharCode(...bytes.subarray(offset, offset + length));
}
function failure2(code, message, diagnostics) {
  diagnostics.push({ severity: "error", code, message });
  return { document: null, diagnostics };
}

// dist/formats/contracts.js
function emptyLossReport() {
  return { lossy: false, entries: [] };
}
function lossReport(entries2) {
  return { lossy: entries2.some((entry) => entry.action !== "preserved"), entries: entries2 };
}

// dist/formats/api.js
function importMusic(input, options = {}) {
  const detected = detectMusicFormat(input, {
    ...options.fileName === void 0 ? {} : { fileName: options.fileName },
    ...options.declaredMediaType === void 0 ? {} : { declaredMediaType: options.declaredMediaType },
    ...options.limits?.maxInputBytes === void 0 ? {} : { maxInputBytes: options.limits.maxInputBytes },
    ...options.limits?.maxExpandedBytes === void 0 ? {} : { maxExpandedBytes: options.limits.maxExpandedBytes },
    ...options.limits?.maxEntryBytes === void 0 ? {} : { maxEntryBytes: options.limits.maxEntryBytes },
    ...options.limits?.maxEntries === void 0 ? {} : { maxEntries: options.limits.maxEntries },
    ...options.limits?.maxCompressionRatio === void 0 ? {} : { maxCompressionRatio: options.limits.maxCompressionRatio },
    ...options.limits?.maxContainerDepth === void 0 ? {} : { maxContainerDepth: options.limits.maxContainerDepth }
  });
  const formatId = options.formatId ?? detected.formatId ?? (detected.candidates.length === 1 ? detected.candidates[0] ?? null : null);
  const diagnostics = [...detected.diagnostics];
  if (formatId === null)
    return failedImport(null, detected.containerId, diagnostics);
  const capability = getFormatCapability(formatId);
  if (detected.formatId !== null && detected.formatId !== formatId) {
    diagnostics.push({ severity: "error", code: "FORMAT_SELECTION_MISMATCH", message: `Requested format ${formatId} conflicts with content identified as ${detected.formatId}` });
    return failedImport(formatId, detected.containerId, diagnostics);
  }
  const explicitMuseScorePackageValidation = formatId === "musescore-package" && detected.containerId === "zip";
  if (detected.formatId === null && !detected.candidates.includes(formatId) && !explicitMuseScorePackageValidation) {
    diagnostics.push({ severity: "error", code: "FORMAT_SELECTION_UNVERIFIED", message: `Requested format ${formatId} is not supported by the input's detected content` });
    return failedImport(formatId, detected.containerId, diagnostics);
  }
  if (!capability.import || capability.adapterVersion === null) {
    diagnostics.push({ severity: "error", code: "FORMAT_ADAPTER_NOT_IMPLEMENTED", message: `Import adapter for ${formatId} is not implemented; registry status is ${capability.status}` });
    return failedImport(formatId, detected.containerId, diagnostics);
  }
  if (formatId !== "musicxml" && formatId !== "musicxml-container" && formatId !== "musescore-xml" && formatId !== "musescore-package" && formatId !== "midi") {
    diagnostics.push({ severity: "error", code: "FORMAT_ADAPTER_NOT_IMPLEMENTED", message: `No import adapter is available for ${formatId}` });
    return failedImport(formatId, detected.containerId, diagnostics);
  }
  if (formatId === "midi") {
    const bytes = input instanceof Uint8Array ? input : new TextEncoder().encode(input);
    const parsed2 = parseMidi(bytes, options.limits?.maxEvents ?? 1e5);
    const allDiagnostics2 = [...diagnostics, ...parsed2.diagnostics];
    return { formatId, containerId: detected.containerId, adapterVersion: capability.adapterVersion, fidelityClass: capability.fidelityClass, document: parsed2.document, diagnostics: allDiagnostics2, diagnosticSummary: summarizeDiagnostics(allDiagnostics2), lossReport: lossReport(parsed2.diagnostics.filter(({ severity }) => severity === "warning").map((item) => ({ code: item.code, field: item.code.replace(/^UNSUPPORTED_/, "").toLowerCase(), action: "unsupported", message: item.message }))) };
  }
  const source = formatId === "musicxml-container" ? extractMusicXmlFromContainer(input, options.limits, diagnostics) : formatId === "musescore-package" ? extractMuseScoreFromPackage(input, options.limits, diagnostics) : textSource(input);
  if (source === null) {
    if (formatId !== "musicxml-container" && formatId !== "musescore-package")
      diagnostics.push({ severity: "error", code: "UNSUPPORTED_TEXT_ENCODING", message: "MusicXML byte input must be valid UTF-8" });
    return failedImport(formatId, detected.containerId, diagnostics);
  }
  if (/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(source)) {
    if (!diagnostics.some(({ code }) => code === "XML_DTD_FORBIDDEN"))
      diagnostics.push({ severity: "error", code: "XML_DTD_FORBIDDEN", message: "XML DTD and entity declarations are disabled for untrusted score input" });
    return failedImport(formatId, detected.containerId, diagnostics);
  }
  const textLimit = options.limits?.maxTextBytes ?? 5 * 1024 * 1024;
  const textBytes = new TextEncoder().encode(source).byteLength;
  if (!Number.isSafeInteger(textLimit) || textLimit <= 0 || textLimit > 16 * 1024 * 1024) {
    diagnostics.push({ severity: "error", code: "INVALID_FORMAT_LIMIT", message: "maxTextBytes must be a positive safe integer no greater than 16777216" });
    return failedImport(formatId, detected.containerId, diagnostics);
  }
  if (textBytes > textLimit) {
    diagnostics.push({ severity: "error", code: "FORMAT_TEXT_LIMIT_EXCEEDED", message: `Text input exceeds ${textLimit} UTF-8 bytes` });
    return failedImport(formatId, detected.containerId, diagnostics);
  }
  if (formatId === "musescore-xml" || formatId === "musescore-package") {
    const parsed2 = parseMuseScore(source, {
      ...options.limits?.maxInputBytes === void 0 ? {} : { maxInputBytes: options.limits.maxInputBytes },
      ...options.limits?.maxNestingDepth === void 0 ? {} : { maxXmlDepth: options.limits.maxNestingDepth }
    });
    const allDiagnostics2 = [...diagnostics, ...parsed2.diagnostics];
    return { formatId, containerId: detected.containerId, adapterVersion: capability.adapterVersion, fidelityClass: capability.fidelityClass, document: parsed2.document, diagnostics: allDiagnostics2, diagnosticSummary: summarizeDiagnostics(allDiagnostics2), lossReport: lossReport(parsed2.diagnostics.filter(({ severity }) => severity === "warning").map((item) => ({ code: item.code, field: item.code.replace(/^UNSUPPORTED_/, "").toLowerCase(), action: "unsupported", message: item.message }))) };
  }
  const parsed = parseMusicXml(source, {
    ...options.limits?.maxInputBytes === void 0 ? {} : { maxInputBytes: options.limits.maxInputBytes },
    ...options.limits?.maxNestingDepth === void 0 ? {} : { maxXmlDepth: options.limits.maxNestingDepth }
  });
  const allDiagnostics = [...diagnostics, ...parsed.diagnostics];
  const report = lossReport(parsed.diagnostics.filter((item) => item.severity === "warning").map((item) => ({
    code: item.code,
    field: item.code.replace(/^UNSUPPORTED_/, "").toLowerCase(),
    action: item.code.includes("UNSUPPORTED") ? "unsupported" : "omitted",
    message: item.message
  })));
  return {
    formatId,
    containerId: detected.containerId,
    adapterVersion: capability.adapterVersion,
    fidelityClass: capability.fidelityClass,
    document: parsed.document,
    diagnostics: allDiagnostics,
    diagnosticSummary: summarizeDiagnostics(allDiagnostics),
    lossReport: report
  };
}
function extractMusicXmlFromContainer(input, limits, diagnostics) {
  const bytes = input instanceof Uint8Array ? input : new TextEncoder().encode(input);
  const extracted = extractZipContainer(bytes, limits);
  diagnostics.push(...extracted.diagnostics);
  if (!extracted.ok)
    return null;
  const containerPaths = [...extracted.entries.keys()].filter((path) => path.toLowerCase() === "meta-inf/container.xml");
  if (containerPaths.length !== 1) {
    diagnostics.push({ severity: "error", code: "MXL_CONTAINER_XML_MISSING", message: "MXL package must contain exactly one META-INF/container.xml member" });
    return null;
  }
  const containerBytes = extracted.entries.get(containerPaths[0] ?? "");
  const containerSource = containerBytes === void 0 ? null : textSource(containerBytes);
  if (containerSource === null) {
    diagnostics.push({ severity: "error", code: "MXL_CONTAINER_ENCODING_INVALID", message: "MXL container.xml must be valid UTF-8" });
    return null;
  }
  if (/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(containerSource)) {
    diagnostics.push({ severity: "error", code: "XML_DTD_FORBIDDEN", message: "XML DTD and entity declarations are disabled for untrusted score input" });
    return null;
  }
  const rootfileMatches = [...containerSource.matchAll(/<rootfile\b([^>]*)>/gi)];
  const candidates = rootfileMatches.map((match) => {
    const attributes = match[1] ?? "";
    const path = attributeValue(attributes, "full-path");
    const mediaType = attributeValue(attributes, "media-type");
    return { path, mediaType };
  }).filter(({ path, mediaType }) => path !== void 0 && (mediaType === void 0 || mediaType === "application/vnd.recordare.musicxml+xml" || /\.(?:xml|musicxml)$/i.test(path)));
  if (candidates.length !== 1) {
    diagnostics.push({ severity: "error", code: candidates.length === 0 ? "MXL_ROOTFILE_MISSING" : "MXL_ROOTFILE_AMBIGUOUS", message: candidates.length === 0 ? "MXL container.xml does not identify a MusicXML rootfile" : "MXL container.xml identifies multiple eligible MusicXML rootfiles" });
    return null;
  }
  const rootPath = candidates[0]?.path;
  if (rootPath === void 0)
    return null;
  const scoreBytes = extracted.entries.get(rootPath);
  if (scoreBytes === void 0) {
    diagnostics.push({ severity: "error", code: "MXL_ROOTFILE_NOT_FOUND", message: `MXL rootfile ${rootPath} is not present in the package` });
    return null;
  }
  const scoreSource = textSource(scoreBytes);
  if (scoreSource === null)
    diagnostics.push({ severity: "error", code: "UNSUPPORTED_TEXT_ENCODING", message: "MXL rootfile must be valid UTF-8 MusicXML" });
  return scoreSource;
}
function extractMuseScoreFromPackage(input, limits, diagnostics) {
  const bytes = input instanceof Uint8Array ? input : new TextEncoder().encode(input);
  const extracted = extractZipContainer(bytes, limits);
  diagnostics.push(...extracted.diagnostics);
  if (!extracted.ok)
    return null;
  const scorePaths = [...extracted.entries.keys()].filter((path) => path.toLowerCase().endsWith(".mscx"));
  if (scorePaths.length === 0) {
    diagnostics.push({ severity: "error", code: "MSCZ_SCORE_MISSING", message: "MuseScore package must contain exactly one .mscx score member" });
    return null;
  }
  if (scorePaths.length !== 1) {
    diagnostics.push({ severity: "error", code: "MSCZ_SCORE_AMBIGUOUS", message: "MuseScore package contains multiple .mscx score members" });
    return null;
  }
  const scoreBytes = extracted.entries.get(scorePaths[0] ?? "");
  const source = scoreBytes === void 0 ? null : textSource(scoreBytes);
  if (source === null)
    diagnostics.push({ severity: "error", code: "MSCZ_SCORE_ENCODING_INVALID", message: "MuseScore .mscx score member must be valid UTF-8" });
  return source;
}
function attributeValue(attributes, name) {
  const match = new RegExp(`\\b${name}\\s*=\\s*(["'])(.*?)\\1`, "i").exec(attributes);
  return match?.[2];
}
function exportMusic(document, formatId, _options = {}) {
  const capability = getFormatCapability(formatId);
  if (!capability.export || capability.adapterVersion === null) {
    const diagnostic2 = { severity: "error", code: "FORMAT_EXPORT_NOT_IMPLEMENTED", message: `Export adapter for ${formatId} is not implemented; registry status is ${capability.status}` };
    return { formatId, containerId: "unknown", adapterVersion: capability.adapterVersion ?? "0", fidelityClass: capability.fidelityClass, data: null, diagnostics: [diagnostic2], diagnosticSummary: summarizeDiagnostics([diagnostic2]), lossReport: emptyLossReport() };
  }
  if (formatId === "midi") {
    const exported2 = exportMidi(document);
    const report2 = lossReport(exported2.diagnostics.map((item) => ({ code: item.code, field: item.code.replace(/^MIDI_EXPORT_/, "").toLowerCase(), action: "omitted", message: item.message })));
    return { formatId, containerId: "midi-smf", adapterVersion: capability.adapterVersion, fidelityClass: capability.fidelityClass, data: exported2.data, diagnostics: exported2.diagnostics, diagnosticSummary: summarizeDiagnostics(exported2.diagnostics), lossReport: report2 };
  }
  if (formatId !== "musicxml") {
    const diagnostic2 = { severity: "error", code: "FORMAT_EXPORT_NOT_IMPLEMENTED", message: `No export adapter is available for ${formatId}` };
    return { formatId, containerId: "unknown", adapterVersion: capability.adapterVersion, fidelityClass: capability.fidelityClass, data: null, diagnostics: [diagnostic2], diagnosticSummary: summarizeDiagnostics([diagnostic2]), lossReport: emptyLossReport() };
  }
  const exported = exportMusicXml(document);
  const report = lossReport(exported.diagnostics.map((item) => ({
    code: item.code,
    field: item.code.replace(/^EXPORT_/, "").toLowerCase(),
    action: item.code.includes("NOT_PRESERVED") || item.code.includes("NOT_REPRESENTED") ? "omitted" : "transformed",
    message: item.message
  })));
  return { formatId, containerId: "plain-text", adapterVersion: capability.adapterVersion, fidelityClass: capability.fidelityClass, data: exported.source, diagnostics: exported.diagnostics, diagnosticSummary: summarizeDiagnostics(exported.diagnostics), lossReport: report };
}
function textSource(input) {
  if (typeof input === "string")
    return input;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(input);
  } catch {
    return null;
  }
}
function failedImport(formatId, containerId, diagnostics) {
  return { formatId, containerId, adapterVersion: null, fidelityClass: null, document: null, diagnostics, diagnosticSummary: summarizeDiagnostics(diagnostics), lossReport: emptyLossReport() };
}

// dist/index.js
var NOTATION_ENGINE_VERSION = "0.1.0";
export {
  GLYPH_CATALOG_VERSION,
  MUSICXML_CHORD_QUALITIES,
  NOTATION_ENGINE_VERSION,
  accidentalGeometry,
  addTimingPositions,
  applyCommand,
  applyHistoryCommand,
  applyHistoryTransaction,
  applyTransaction,
  articulationGlyphId,
  articulationMark,
  beamForHeads,
  buildPlaybackPlan,
  chordSymbolLabel,
  compareTimingPositions,
  createHistory,
  createScore,
  detectMusicFormat,
  diagnosticCategory,
  directionMark,
  dotForEvent,
  duration,
  durationValue,
  effectiveTimingDuration,
  emptyLossReport,
  engraveMeasure,
  engraveScore,
  eventAnchor,
  eventX,
  exportMidi,
  exportMusic,
  exportMusicXml,
  flagForDuration,
  flagForStem,
  glyphCatalog,
  glyphDefinition,
  glyphIdForAccidental,
  greatestCommonDivisor,
  importMusic,
  inspectZipContainer,
  instrumentTranspositionPolicy,
  layoutScore,
  layoutTablature,
  linkTablature,
  listFormatCapabilities,
  listSupportedFormats,
  lossReport,
  lyricMark,
  notehead,
  parseCommand,
  parseMuseScore,
  parseMusicXml,
  parseSafeXml,
  parseScore,
  pitchY,
  redo,
  renderScoreLayoutSvg,
  renderScoreSvg,
  renderTablatureSvg,
  resolveChordQuality,
  restGeometry,
  serializeCommand,
  serializeScore,
  slurBetween,
  staffGeometry,
  staffLineY,
  staffPositionForPitch,
  stemForNotehead,
  subtractTimingPositions,
  summarizeDiagnostics,
  textMark,
  tieBetween,
  timingPosition,
  timingPositionValue,
  transposeScore,
  transposeScoreByInstrumentInterval,
  transposeScoreByInstrumentMetadata,
  traverseScore,
  undo,
  validateScore
};
