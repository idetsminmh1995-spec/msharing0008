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

// dist/glyphs/bravura-data.js
var BRAVURA_VERSION = 1.482;
var SMUFL_FONT_NAME = "Bravura";
var SMUFL_UNITS_PER_EM = 1e3;
var SMUFL_UNITS_PER_STAFF_SPACE = SMUFL_UNITS_PER_EM / 4;
var SMUFL_ENGRAVING_DEFAULTS = {
  arrowShaftThickness: 0.16,
  barlineSeparation: 0.4,
  beamSpacing: 0.25,
  beamThickness: 0.5,
  bracketThickness: 0.5,
  dashedBarlineDashLength: 0.5,
  dashedBarlineGapLength: 0.25,
  dashedBarlineThickness: 0.16,
  hBarThickness: 1,
  hairpinThickness: 0.16,
  legerLineExtension: 0.4,
  legerLineThickness: 0.16,
  lyricLineThickness: 0.16,
  octaveLineThickness: 0.16,
  pedalLineThickness: 0.16,
  repeatBarlineDotSeparation: 0.16,
  repeatEndingLineThickness: 0.16,
  slurEndpointThickness: 0.1,
  slurMidpointThickness: 0.22,
  staffLineThickness: 0.13,
  stemThickness: 0.12,
  subBracketThickness: 0.16,
  textEnclosureThickness: 0.16,
  thickBarlineThickness: 0.5,
  thinBarlineThickness: 0.16,
  thinThickBarlineSeparation: 0.4,
  tieEndpointThickness: 0.1,
  tieMidpointThickness: 0.22,
  tupletBracketThickness: 0.16
};
var SMUFL_ANCHORS = {
  "noteheadBlack": {
    "cutOutNW": [0.208, 0.3],
    "cutOutSE": [0.94, -0.296],
    "splitStemDownNE": [0.968, -0.248],
    "splitStemDownNW": [0.12, -0.416],
    "splitStemUpSE": [1.092, 0.392],
    "splitStemUpSW": [0.312, 0.356],
    "stemDownNW": [0, -0.168],
    "stemUpSE": [1.18, 0.168]
  },
  "noteheadHalf": {
    "cutOutNW": [0.204, 0.296],
    "cutOutSE": [0.98, -0.3],
    "splitStemDownNE": [0.956, -0.3],
    "splitStemDownNW": [0.128, -0.428],
    "splitStemUpSE": [1.108, 0.372],
    "splitStemUpSW": [0.328, 0.38],
    "stemDownNW": [0, -0.168],
    "stemUpSE": [1.18, 0.168]
  },
  "noteheadWhole": {
    "cutOutNW": [0.172, 0.332],
    "cutOutSE": [1.532, -0.364]
  },
  "noteheadXBlack": {
    "stemDownNW": [0, -0.44],
    "stemUpSE": [1.16, 0.444]
  },
  "noteheadXHalf": {
    "stemDownNW": [0, -0.412],
    "stemUpSE": [1.336, 0.412]
  },
  "noteheadDiamondBlack": {
    "stemDownNW": [0, 0],
    "stemUpSE": [0.978, 0]
  },
  "noteheadDiamondHalf": {
    "stemDownNW": [0, 0],
    "stemUpSE": [0.978, 0]
  },
  "noteheadTriangleUpBlack": {
    "stemDownNW": [0, -0.5],
    "stemUpSE": [1.172, -0.5]
  },
  "noteheadTriangleUpHalf": {
    "stemDownNW": [0, -0.46],
    "stemUpSE": [1.14, -0.46]
  },
  "noteheadSquareBlack": {
    "stemDownNW": [0, -0.5],
    "stemUpSE": [1.252, 0.5]
  },
  "noteheadSquareWhite": {
    "stemDownNW": [0, -0.5],
    "stemUpSE": [1.252, 0.5]
  },
  "accidentalSharp": {
    "cutOutNE": [0.84, 0.896],
    "cutOutNW": [0.144, 0.568],
    "cutOutSE": [0.84, -0.596],
    "cutOutSW": [0.144, -0.896]
  },
  "accidentalFlat": {
    "cutOutNE": [0.252, 0.656],
    "cutOutSE": [0.504, -0.476]
  },
  "accidentalNatural": {
    "cutOutNE": [0.192, 0.776],
    "cutOutSW": [0.476, -0.828]
  },
  "accidentalDoubleFlat": {
    "cutOutNE": [0.988, 0.644],
    "cutOutSE": [1.336, -0.396]
  },
  "flag8thUp": {
    "graceNoteSlashNE": [1.284, -0.796],
    "graceNoteSlashSW": [-0.644, -2.456],
    "stemUpNW": [0, -0.04]
  },
  "flag16thUp": {
    "stemUpNW": [0, -0.088]
  },
  "flag32ndUp": {
    "stemUpNW": [0, 0.376]
  },
  "flag64thUp": {
    "stemUpNW": [0, 1.172]
  },
  "flag128thUp": {
    "stemUpNW": [0, 1.9]
  },
  "flag8thDown": {
    "graceNoteSlashNW": [-0.596, 2.168],
    "graceNoteSlashSE": [1.328, 0.628],
    "stemDownSW": [0, 0.132]
  },
  "flag16thDown": {
    "stemDownSW": [0, 0.128]
  },
  "flag32ndDown": {
    "stemDownSW": [0, -0.448]
  },
  "flag64thDown": {
    "stemDownSW": [0, -1.244]
  },
  "flag128thDown": {
    "stemDownSW": [0, -2.076]
  }
};
var SMUFL_GLYPH_DATA = {
  "noteheadBlack": {
    codepoint: 57508,
    advance: 295,
    bBoxSW: [0, -125],
    bBoxNE: [295, 125],
    path: "M 97 -125 C 186 -125 295 -43 295 42 C 295 93 255 125 198 125 C 88 125 0 44 0 -42 C 0 -94 43 -125 97 -125 Z"
  },
  "noteheadHalf": {
    codepoint: 57507,
    advance: 295,
    bBoxSW: [0, -125],
    bBoxNE: [295, 125],
    path: "M 97 -125 C 262 -125 295 9 295 42 C 295 93 254 125 196 125 C 47 125 0 10 0 -42 C 0 -95 42 -125 97 -125 Z M 173 -46 C 128 -76 97 -87 75 -87 C 54 -87 42 -76 35 -64 C 32 -58 29 -51 29 -44 C 29 -22 51 5 120 45 C 170 74 201 84 221 84 C 240 84 251 75 258 63 C 261 57 264 51 264 44 C 264 24 243 0 173 -46 Z"
  },
  "noteheadWhole": {
    codepoint: 57506,
    advance: 422,
    bBoxSW: [0, -125],
    bBoxNE: [422, 125],
    path: "M 216 125 C 83 125 0 70 0 2 C 0 -65 57 -125 206 -125 C 370 -125 422 -68 422 2 C 422 73 309 125 216 125 Z M 111 63 C 122 98 159 103 190 103 C 259 103 314 29 314 -31 C 314 -38 313 -44 312 -50 C 307 -75 293 -92 268 -98 C 258 -101 247 -102 237 -102 C 228 -102 220 -101 211 -98 C 194 -93 178 -84 164 -72 C 156 -65 149 -58 143 -50 C 123 -27 108 7 108 39 C 108 47 109 55 111 63 Z"
  },
  "noteheadXBlack": {
    codepoint: 57513,
    advance: 290,
    bBoxSW: [0, -125],
    bBoxNE: [290, 125],
    path: "M 285 -99 L 166 0 L 285 100 C 288 102 290 107 290 111 C 290 119 283 125 277 125 C 275 125 272 124 270 123 L 144 18 L 20 123 C 18 124 15 125 12 125 C 5 125 0 118 0 112 C 0 108 2 103 5 100 L 124 0 L 5 -99 C 1 -102 0 -106 0 -110 C 0 -118 5 -125 13 -125 C 16 -125 18 -124 20 -122 L 144 -17 L 270 -122 C 272 -124 275 -125 277 -125 C 285 -125 290 -117 290 -111 C 290 -106 288 -102 285 -99 Z"
  },
  "noteheadXHalf": {
    codepoint: 57512,
    advance: 334,
    bBoxSW: [0, -125],
    bBoxNE: [334, 125],
    path: "M 205 125 C 199 125 193 123 188 118 L 145 68 L 80 119 C 76 123 72 125 66 125 L 25 125 C 13 125 3 114 3 103 C 3 97 5 92 10 86 L 97 15 L 5 -88 C 2 -91 0 -96 0 -103 C 0 -115 10 -125 22 -125 L 128 -125 C 134 -125 141 -123 145 -118 L 188 -69 L 252 -119 C 257 -122 262 -125 267 -125 L 309 -125 C 320 -125 332 -113 332 -102 C 332 -96 329 -91 323 -87 L 237 -15 L 329 88 C 333 91 334 96 334 103 C 334 115 325 125 311 125 Z M 25 103 L 66 103 L 162 23 L 232 103 L 285 103 L 190 -4 L 309 -103 L 267 -103 L 172 -24 L 102 -103 L 49 -103 L 143 3 Z"
  },
  "noteheadXWhole": {
    codepoint: 57511,
    advance: 377,
    bBoxSW: [0, -125],
    bBoxNE: [377, 125],
    path: "M 189 -66 L 253 -119 C 257 -123 262 -125 267 -125 L 355 -125 C 367 -125 377 -114 377 -103 C 377 -97 374 -91 369 -86 L 286 0 L 369 86 C 374 91 376 97 376 103 C 376 114 367 125 356 125 L 267 125 C 262 125 257 123 253 119 L 189 65 L 124 119 C 120 123 115 125 110 125 L 21 125 C 11 125 0 114 0 103 C 0 97 3 91 8 86 L 92 0 L 8 -86 C 3 -91 1 -97 1 -103 C 1 -114 10 -125 22 -125 L 110 -125 C 115 -125 120 -123 124 -119 Z M 268 -98 L 189 -31 L 109 -98 L 61 -98 L 170 0 L 61 98 L 109 98 L 189 31 L 268 98 L 317 98 L 208 0 L 317 -98 Z"
  },
  "noteheadDiamondBlack": {
    codepoint: 57563,
    advance: 245,
    bBoxSW: [0, -141],
    bBoxNE: [245, 141],
    path: "M 130 138 C 128 141 126 141 124 141 C 121 141 119 140 118 138 L 2 5 C 0 3 0 2 0 0 C 0 -3 1 -4 2 -5 L 118 -138 C 119 -140 122 -141 124 -141 C 126 -141 128 -140 130 -138 L 243 -5 C 244 -4 245 -2 245 0 C 245 2 244 4 243 5 Z"
  },
  "noteheadDiamondHalf": {
    codepoint: 57561,
    advance: 245,
    bBoxSW: [0, -141],
    bBoxNE: [245, 141],
    path: "M 130 138 C 128 141 126 141 124 141 C 121 141 119 140 118 138 L 2 5 C 1 3 0 2 0 0 C 0 -3 1 -4 2 -5 L 118 -138 C 119 -140 122 -141 124 -141 C 126 -141 128 -140 130 -138 L 243 -5 C 244 -4 245 -2 245 0 C 245 2 244 4 243 5 Z M 141 -89 L 46 21 L 107 90 L 199 -21 Z"
  },
  "noteheadDiamondWhole": {
    codepoint: 57560,
    advance: 416,
    bBoxSW: [0.25, -141],
    bBoxNE: [416.5, 141],
    path: "M 200 -138 C 205 -142 211 -142 216 -138 L 412 -6 C 418 -2 418 1 412 5 L 216 138 C 211 142 205 142 200 138 L 4 5 C -1 1 -1 -2 4 -6 Z M 178 -73 C 172 -77 167 -77 161 -73 L 95 -31 C 90 -27 90 -23 95 -20 L 238 77 C 243 81 249 81 254 77 L 320 34 C 326 31 326 27 320 23 Z"
  },
  "noteheadTriangleUpBlack": {
    codepoint: 57534,
    advance: 293,
    bBoxSW: [0, -125],
    bBoxNE: [293, 125],
    path: "M 293 -125 L 144 125 L 0 -125 Z"
  },
  "noteheadTriangleUpHalf": {
    codepoint: 57532,
    advance: 285,
    bBoxSW: [0, -125],
    bBoxNE: [285, 125],
    path: "M 149 125 C 146 125 142 123 140 120 L 2 -109 C 1 -111 0 -113 0 -115 C 0 -120 5 -125 10 -125 L 275 -125 C 282 -125 285 -120 285 -115 C 285 -113 285 -112 284 -110 L 158 120 C 157 121 153 125 149 125 Z M 171 -96 L 80 -96 L 161 53 L 206 -26 Z"
  },
  "noteheadTriangleUpWhole": {
    codepoint: 57531,
    advance: 319,
    bBoxSW: [0, -125],
    bBoxNE: [319, 125],
    path: "M 309 -125 C 315 -125 319 -120 319 -115 C 319 -113 318 -111 318 -110 L 166 120 C 165 123 162 125 158 125 C 156 125 152 123 150 120 L 1 -110 C 1 -111 0 -113 0 -115 C 0 -120 4 -125 10 -125 Z M 118 -95 C 109 -95 101 -76 101 -67 C 101 -12 137 39 158 75 C 180 38 215 -12 215 -68 C 215 -77 209 -95 200 -95 Z"
  },
  "noteheadSquareBlack": {
    codepoint: 57529,
    advance: 313,
    bBoxSW: [0, -125],
    bBoxNE: [313, 125],
    path: "M 313 -125 L 313 125 L 0 125 L 0 -125 Z"
  },
  "noteheadSquareWhite": {
    codepoint: 57528,
    advance: 313,
    bBoxSW: [0, -125],
    bBoxNE: [313, 125],
    path: "M 313 -125 L 313 125 L 0 125 L 0 -125 Z M 28 -96 L 28 97 L 285 97 L 285 -96 Z"
  },
  "graceNoteSlashStemUp": {
    codepoint: 58724,
    advance: 505,
    bBoxSW: [0, 0],
    bBoxNE: [505, 401],
    path: "M 30 0 C 37 0 43 2 48 6 L 494 348 C 501 353 505 363 505 372 C 505 377 503 385 499 390 C 494 398 487 401 477 401 C 472 401 464 400 459 396 L 13 54 C 4 48 0 39 0 30 C 0 22 2 17 7 11 C 13 4 20 0 30 0 Z"
  },
  "restWhole": {
    codepoint: 58595,
    advance: 283,
    bBoxSW: [0, -135],
    bBoxNE: [282, 9],
    path: "M 282 -109 L 282 -17 C 282 -2 270 9 256 9 L 26 9 C 11 9 0 -2 0 -17 L 0 -109 C 0 -123 11 -135 26 -135 L 256 -135 C 270 -135 282 -123 282 -109 Z"
  },
  "restHalf": {
    codepoint: 58596,
    advance: 283,
    bBoxSW: [0, -2],
    bBoxNE: [282, 142],
    path: "M 282 24 L 282 116 C 282 131 270 142 256 142 L 26 142 C 11 142 0 131 0 116 L 0 24 C 0 10 11 -2 26 -2 L 256 -2 C 270 -2 282 10 282 24 Z"
  },
  "restQuarter": {
    codepoint: 58597,
    advance: 270,
    bBoxSW: [1, -375],
    bBoxNE: [270, 373],
    path: "M 78 -38 C 94 -58 108 -77 121 -98 C 123 -102 127 -110 127 -112 C 127 -113 127 -115 126 -116 C 124 -120 120 -121 115 -121 C 111 -121 103 -119 99 -118 C 94 -118 88 -115 83 -115 C 40 -115 1 -158 1 -211 C 1 -261 44 -310 117 -366 C 125 -372 135 -375 143 -375 C 150 -375 157 -373 158 -369 C 159 -366 160 -364 160 -362 C 160 -353 152 -345 144 -338 C 131 -338 120 -311 118 -302 C 115 -294 114 -285 114 -276 C 114 -245 129 -210 161 -204 C 166 -203 171 -203 177 -203 C 206 -203 239 -214 255 -220 C 256 -220 257 -221 258 -221 C 261 -222 263 -222 265 -222 C 268 -222 270 -221 270 -218 C 270 -206 244 -173 233 -161 C 195 -115 164 -78 164 -22 C 164 -18 165 -13 165 -9 C 169 49 205 97 231 138 C 234 143 235 148 235 153 C 235 163 231 172 231 172 C 231 172 83 348 66 365 C 61 370 54 373 48 373 C 38 373 28 366 28 352 C 28 347 29 342 32 336 C 36 325 93 274 93 202 C 93 165 78 122 33 75 C 23 65 19 54 19 46 C 19 32 29 22 29 22 Z"
  },
  "rest8th": {
    codepoint: 58598,
    advance: 250,
    bBoxSW: [0, -251],
    bBoxNE: [247, 174],
    path: "M 134 107 C 134 144 104 174 67 174 C 30 174 0 144 0 107 C 0 86 12 68 27 56 C 36 50 45 45 55 43 C 63 41 72 39 81 39 C 95 39 109 42 120 46 C 134 50 143 54 156 61 C 158 62 160 62 161 62 C 165 62 166 58 166 53 C 166 50 166 46 165 42 C 162 27 90 -172 72 -238 C 72 -250 95 -251 101 -251 C 112 -251 126 -249 136 -241 C 139 -239 237 112 237 112 C 241 130 246 146 247 151 C 247 161 237 166 235 167 C 233 167 230 167 224 163 C 217 157 167 97 134 97 Z"
  },
  "rest16th": {
    codepoint: 58599,
    advance: 320,
    bBoxSW: [0, -500],
    bBoxNE: [320, 179],
    path: "M 208 111 C 208 149 178 179 140 179 C 103 179 72 149 72 111 C 72 91 84 72 100 60 C 108 54 118 49 128 46 C 135 44 143 43 152 43 C 166 43 182 46 194 50 C 208 54 217 58 230 65 C 233 66 235 67 237 67 C 240 67 242 65 242 60 C 242 57 241 52 239 45 C 237 37 193 -101 184 -120 C 176 -139 149 -151 135 -151 C 136 -147 136 -144 136 -141 C 136 -103 105 -73 68 -73 C 30 -73 0 -103 0 -141 C 0 -161 12 -180 28 -192 C 36 -198 45 -203 55 -206 C 63 -208 71 -209 80 -209 C 94 -209 110 -206 122 -202 C 136 -198 142 -195 155 -188 C 157 -188 159 -190 159 -193 C 159 -194 158 -195 158 -196 L 63 -479 C 63 -480 62 -481 62 -482 C 62 -490 71 -500 93 -500 C 122 -500 127 -488 131 -477 L 247 -96 C 273 -11 292 56 292 56 C 292 56 317 144 319 157 C 319 159 320 160 320 161 C 320 167 312 171 310 172 C 305 172 302 170 299 168 C 292 162 242 102 208 101 Z"
  },
  "rest32nd": {
    codepoint: 58600,
    advance: 363,
    bBoxSW: [0, -500],
    bBoxNE: [363, 426],
    path: "M 353 419 C 348 419 345 417 342 415 C 335 410 285 349 251 349 L 251 358 C 251 396 221 426 183 426 C 146 426 115 396 115 358 C 115 338 127 320 143 308 C 151 301 161 297 171 294 C 179 292 187 290 197 290 C 211 290 226 293 238 297 C 252 302 260 305 273 312 C 274 313 276 313 277 313 C 284 313 288 303 288 297 C 288 296 287 294 287 293 L 248 133 C 243 117 210 97 194 97 C 195 100 195 103 195 106 C 195 144 164 174 127 174 C 89 174 59 144 59 106 C 59 86 71 68 87 56 C 95 49 104 45 114 42 C 122 40 131 38 141 38 C 155 38 170 41 181 45 C 195 50 203 53 216 60 C 217 61 218 61 219 61 C 224 61 226 53 226 48 L 186 -116 C 181 -137 150 -150 135 -151 C 136 -147 136 -144 136 -141 C 136 -103 106 -73 68 -73 C 31 -73 0 -103 0 -141 C 0 -161 12 -180 28 -192 C 36 -198 46 -203 56 -206 C 63 -208 71 -209 80 -209 C 94 -209 110 -206 122 -202 C 136 -198 145 -194 158 -187 C 159 -186 160 -186 161 -186 C 164 -186 167 -189 167 -192 C 167 -196 98 -471 96 -478 C 95 -480 95 -482 95 -484 C 95 -492 101 -500 122 -500 C 154 -500 157 -490 161 -479 C 164 -467 336 303 336 303 C 336 303 360 392 362 404 C 362 406 363 407 363 408 C 363 417 355 419 353 419 Z"
  },
  "rest64th": {
    codepoint: 58601,
    advance: 424,
    bBoxSW: [0, -753],
    bBoxNE: [423, 430],
    path: "M 414 423 C 409 423 406 421 403 419 C 395 413 345 352 311 352 C 312 355 312 358 312 362 C 312 399 281 430 244 430 C 206 430 176 399 176 362 C 176 341 188 323 204 311 C 212 305 221 300 231 297 C 239 295 248 293 258 293 C 272 293 287 296 298 300 C 312 305 321 309 334 315 C 336 316 339 317 341 317 C 346 317 350 313 350 306 C 350 303 349 300 348 296 C 347 293 313 151 309 140 C 302 121 266 100 249 100 L 249 110 C 249 147 219 178 181 178 C 144 178 113 147 113 110 C 113 89 125 71 141 59 C 149 53 159 48 169 45 C 177 43 185 42 194 42 C 208 42 224 44 236 48 C 250 53 263 57 276 63 C 278 64 279 64 280 64 C 284 64 286 60 286 55 C 286 53 286 52 285 50 C 283 41 247 -104 244 -112 C 236 -138 209 -147 195 -147 L 195 -137 C 195 -100 165 -69 127 -69 C 90 -69 59 -100 59 -137 C 59 -158 71 -176 87 -188 C 96 -194 105 -199 115 -202 C 123 -204 133 -206 142 -206 C 156 -206 170 -203 182 -199 C 196 -194 199 -190 212 -184 C 213 -183 214 -183 215 -183 C 220 -183 221 -191 221 -197 C 221 -200 220 -204 220 -205 C 219 -210 184 -353 180 -364 C 174 -385 148 -394 135 -394 C 136 -391 136 -388 136 -385 C 136 -347 106 -317 68 -317 C 31 -317 0 -347 0 -385 C 0 -405 12 -423 28 -435 C 36 -442 45 -446 55 -449 C 63 -451 72 -453 82 -453 C 96 -453 111 -450 122 -446 C 136 -441 133 -444 146 -437 C 148 -436 149 -436 150 -436 C 155 -436 158 -441 158 -447 C 158 -449 157 -451 157 -453 L 85 -732 C 84 -735 84 -737 84 -739 C 84 -748 93 -753 116 -753 C 140 -753 145 -747 149 -736 C 151 -727 159 -709 279 -193 C 280 -193 299 -112 303 -94 L 396 306 C 396 306 420 395 423 408 C 423 419 418 422 414 423 Z"
  },
  "rest128th": {
    codepoint: 58602,
    advance: 485,
    bBoxSW: [0, -750],
    bBoxNE: [485, 689],
    path: "M 373 621 C 373 659 343 689 305 689 C 268 689 237 659 237 621 C 237 601 249 583 265 571 C 273 564 283 559 293 557 C 301 555 310 553 319 553 C 333 553 348 556 359 560 C 360 560 361 561 362 561 C 374 565 383 569 395 575 C 397 576 401 577 403 577 C 409 577 415 573 415 564 C 415 562 415 559 414 556 C 410 537 379 413 375 399 C 371 384 330 354 311 354 L 311 364 C 311 401 281 432 243 432 C 206 432 175 401 175 364 C 175 343 187 325 203 313 C 212 307 221 302 231 299 C 239 297 247 296 256 296 C 270 296 286 298 298 302 C 312 307 330 316 343 322 C 344 323 345 323 346 323 C 350 323 351 317 351 310 C 351 305 350 300 349 296 L 310 140 C 305 120 270 100 254 100 L 254 110 C 254 147 224 178 186 178 C 149 178 118 147 118 110 C 118 89 130 71 146 59 C 154 53 164 48 174 45 C 182 43 192 41 201 41 C 215 41 229 44 241 48 C 255 53 263 57 276 63 C 278 64 280 65 282 65 C 286 65 288 61 288 55 C 288 52 287 48 286 44 C 283 29 253 -93 248 -109 C 240 -136 210 -147 195 -147 C 195 -144 196 -141 196 -137 C 196 -100 165 -69 128 -69 C 90 -69 60 -100 60 -137 C 60 -158 72 -176 88 -188 C 96 -194 105 -199 115 -202 C 123 -204 133 -206 142 -206 C 156 -206 170 -203 182 -199 C 196 -194 204 -190 217 -184 C 218 -183 220 -183 221 -183 C 225 -183 227 -187 227 -191 C 225 -199 193 -340 185 -359 C 172 -393 153 -394 139 -395 L 136 -385 C 136 -347 106 -317 68 -317 C 31 -317 0 -347 0 -385 C 0 -405 12 -423 28 -436 C 36 -442 46 -447 56 -449 C 64 -451 73 -453 82 -453 C 96 -453 111 -450 122 -446 C 123 -446 124 -445 125 -445 C 137 -441 146 -437 158 -431 C 159 -431 160 -430 161 -430 C 164 -430 166 -432 166 -435 C 166 -436 166 -438 165 -439 C 163 -446 93 -729 91 -734 C 91 -744 97 -750 120 -750 C 152 -750 156 -746 160 -734 L 457 566 C 457 566 482 654 484 667 C 484 669 485 670 485 671 C 485 677 477 681 475 682 C 470 682 467 680 464 678 C 457 673 407 612 373 611 Z"
  },
  "accidentalSharp": {
    codepoint: 57954,
    advance: 249,
    bBoxSW: [0, -348],
    bBoxNE: [249, 350],
    path: "M 237 118 C 244 121 249 129 249 135 L 249 206 C 249 211 246 214 242 214 C 240 214 239 214 237 213 C 237 213 217 205 212 204 C 205 204 198 209 198 217 L 198 339 C 198 345 192 350 184 350 C 174 350 168 345 168 339 L 168 209 C 167 199 164 186 155 180 C 143 173 109 159 92 155 C 83 155 80 167 80 175 L 80 295 C 80 301 73 306 66 306 C 56 306 50 301 50 295 L 50 160 C 50 146 44 136 38 133 C 32 130 12 122 12 122 C 5 120 0 112 0 106 L 0 35 C 0 29 3 26 8 26 C 9 26 11 27 12 27 C 12 27 27 33 34 37 C 35 37 36 38 37 38 C 44 38 50 28 50 20 L 50 -79 C 50 -90 45 -99 39 -102 C 33 -104 12 -113 12 -113 C 5 -115 0 -123 0 -129 L 0 -200 C 0 -206 3 -209 8 -209 C 9 -209 11 -208 12 -208 C 12 -208 26 -202 35 -199 C 36 -198 37 -198 38 -198 C 45 -198 50 -209 50 -214 L 50 -337 C 50 -343 56 -348 63 -348 C 73 -348 80 -343 80 -337 L 80 -198 C 80 -185 85 -178 90 -176 L 151 -151 C 152 -151 154 -150 155 -150 C 163 -150 168 -162 168 -168 L 168 -293 C 168 -299 174 -304 181 -304 C 192 -304 198 -299 198 -293 L 198 -151 C 198 -143 202 -131 209 -128 C 216 -125 237 -117 237 -117 C 244 -114 249 -106 249 -100 L 249 -29 C 249 -24 246 -21 242 -21 C 240 -21 239 -21 237 -22 L 211 -32 C 205 -32 198 -26 198 -14 L 198 79 C 198 86 203 105 211 108 Z M 168 -45 C 162 -65 115 -85 92 -85 C 86 -85 81 -83 80 -80 C 78 -76 77 -54 77 -30 C 77 1 78 36 80 44 C 82 61 128 82 153 82 C 160 82 166 80 168 76 C 170 71 172 46 172 19 C 172 -8 170 -36 168 -45 Z"
  },
  "accidentalFlat": {
    codepoint: 57952,
    advance: 226,
    bBoxSW: [0, -175],
    bBoxNE: [226, 439],
    path: "M 12 -170 C 15 -174 18 -175 21 -175 C 24 -175 27 -173 27 -173 C 57 -156 81 -129 106 -112 C 195 -50 226 11 226 57 C 226 114 182 150 136 153 C 129 153 122 152 115 150 C 104 147 92 143 81 136 C 75 131 64 122 59 122 C 57 122 56 122 54 123 C 47 126 43 133 43 140 C 44 162 50 402 50 422 C 50 433 41 439 31 439 C 17 439 1 429 0 411 C 0 411 4 -160 12 -170 Z M 47 -81 C 47 -81 44 -21 44 19 C 44 35 45 47 46 51 C 50 63 76 85 90 93 C 99 98 108 100 116 100 C 126 100 135 96 141 89 C 151 78 157 61 157 42 C 157 24 152 3 140 -18 C 127 -42 98 -74 68 -93 C 64 -95 61 -96 58 -96 C 49 -96 47 -86 47 -81 Z"
  },
  "accidentalNatural": {
    codepoint: 57953,
    advance: 168,
    bBoxSW: [0, -335],
    bBoxNE: [168, 341],
    path: "M 141 181 C 139 181 138 180 137 180 C 137 180 73 157 47 157 C 41 157 37 158 37 162 L 37 329 C 37 336 31 341 25 341 L 12 341 C 5 341 0 336 0 329 L 0 -186 C 0 -192 3 -195 8 -195 C 9 -195 11 -194 12 -194 C 12 -194 14 -194 15 -193 C 29 -187 85 -163 114 -163 C 124 -163 131 -166 131 -174 L 131 -323 C 131 -330 136 -335 143 -335 L 156 -335 C 162 -335 168 -330 168 -323 L 168 179 C 168 184 164 187 160 187 C 159 187 157 187 156 186 Z M 37 39 C 37 53 98 79 122 79 C 128 79 131 78 131 74 L 131 -29 C 131 -47 74 -70 49 -70 C 42 -70 37 -68 37 -64 Z"
  },
  "accidentalDoubleSharp": {
    codepoint: 57955,
    advance: 250,
    bBoxSW: [0, -125],
    bBoxNE: [247, 127],
    path: "M 190 -32 C 179 -26 143 -6 143 1 C 143 15 176 30 190 35 C 194 35 198 34 202 34 C 218 34 233 38 240 44 C 245 49 247 64 247 80 C 247 97 244 115 240 120 C 236 125 220 127 203 127 C 185 127 167 125 162 120 C 158 117 157 99 157 81 C 152 70 136 34 124 34 C 110 34 94 67 90 81 C 90 98 87 116 82 120 C 78 125 62 127 46 127 C 29 127 11 125 5 120 C 2 118 0 101 0 83 C 0 65 2 47 5 44 C 12 38 30 34 47 34 C 51 34 54 35 57 35 C 68 29 104 9 104 2 C 104 -11 72 -27 58 -32 L 48 -32 C 30 -32 11 -34 5 -39 C 2 -42 0 -59 0 -77 C 0 -95 2 -113 5 -115 C 12 -121 28 -125 45 -125 C 60 -125 76 -122 82 -115 C 88 -110 90 -93 90 -77 C 90 -76 91 -74 92 -73 C 98 -59 110 -31 123 -31 C 136 -31 153 -63 157 -77 C 157 -95 158 -112 162 -115 C 169 -121 185 -125 202 -125 C 218 -125 233 -122 240 -115 C 245 -110 247 -95 247 -79 C 247 -62 244 -44 240 -39 C 235 -34 217 -32 200 -32 Z"
  },
  "accidentalDoubleFlat": {
    codepoint: 57956,
    advance: 413,
    bBoxSW: [0, -175],
    bBoxNE: [411, 437],
    path: "M 314 151 C 309 151 305 151 300 150 C 288 147 277 141 267 135 C 260 131 252 122 243 122 C 241 122 239 122 238 123 C 231 125 228 132 228 140 C 228 161 234 402 234 421 C 234 432 225 437 215 437 C 202 437 186 428 184 411 C 184 411 185 274 187 135 C 172 145 155 151 136 151 L 130 151 C 125 151 120 151 116 150 C 104 147 93 141 83 135 C 75 131 68 122 59 122 C 57 122 56 122 54 123 C 47 125 43 132 43 140 C 43 161 50 402 50 421 C 50 432 41 437 31 437 C 17 437 1 428 0 411 C 0 411 5 -161 12 -170 C 15 -174 18 -175 21 -175 C 24 -175 27 -173 27 -173 C 58 -157 83 -129 106 -112 C 143 -86 171 -59 190 -35 C 192 -110 194 -167 197 -170 C 200 -174 203 -175 205 -175 C 208 -175 211 -173 211 -173 C 242 -157 266 -129 289 -113 C 379 -50 411 11 411 57 C 411 113 367 150 320 151 Z M 141 -18 C 128 -42 99 -73 67 -93 C 64 -95 60 -96 58 -96 C 50 -96 47 -86 47 -80 C 47 -80 44 -21 44 18 C 44 34 45 46 46 50 C 50 63 77 85 91 93 C 100 98 109 100 117 100 C 127 100 135 97 141 90 C 151 78 157 61 157 41 C 157 23 152 2 141 -18 Z M 324 -18 C 312 -42 283 -73 251 -93 C 247 -95 244 -96 242 -96 C 234 -96 231 -86 231 -80 C 231 -80 228 -11 228 27 C 228 38 228 47 229 50 C 233 63 260 85 275 93 C 284 98 293 100 301 100 C 311 100 319 97 325 90 C 334 78 340 61 340 41 C 340 23 335 3 324 -18 Z"
  },
  "augmentationDot": {
    codepoint: 57831,
    advance: 100,
    bBoxSW: [0, -50],
    bBoxNE: [100, 50],
    path: "M 100 0 C 100 28 78 50 50 50 C 22 50 0 28 0 0 C 0 -28 22 -50 50 -50 C 78 -50 100 -28 100 0 Z"
  },
  "gClef": {
    codepoint: 57424,
    advance: 671,
    bBoxSW: [0, -658],
    bBoxNE: [671, 1098],
    path: "M 376 415 C 374 427 376 428 382 434 C 398 449 419 470 438 491 C 522 583 572 702 572 815 C 572 902 548 988 507 1048 C 492 1070 466 1098 455 1098 C 441 1098 410 1072 390 1050 C 316 968 292 843 292 739 C 292 681 299 616 306 575 C 308 563 309 561 297 551 C 233 498 164 437 112 373 C 43 287 0 194 0 87 C 0 -87 119 -252 364 -252 C 387 -252 413 -250 433 -246 C 444 -244 446 -243 448 -255 C 460 -322 475 -409 475 -456 C 475 -604 375 -622 316 -622 C 262 -622 236 -606 236 -593 C 236 -586 245 -583 268 -576 C 299 -567 335 -540 335 -482 C 335 -427 300 -380 239 -380 C 172 -380 132 -433 132 -495 C 132 -560 171 -658 322 -658 C 389 -658 519 -628 519 -458 C 519 -401 501 -306 490 -244 C 488 -232 489 -233 503 -227 C 604 -187 671 -102 671 11 C 671 139 577 252 430 252 C 404 252 404 252 401 270 Z M 470 943 C 503 943 530 916 530 861 C 530 792 497 728 419 650 C 403 634 379 611 356 591 C 349 585 345 586 343 599 C 339 625 337 659 337 691 C 337 847 409 943 470 943 Z M 361 262 C 364 243 364 244 346 238 C 258 208 201 129 201 44 C 201 -46 248 -110 316 -133 C 324 -136 336 -139 343 -139 C 351 -139 355 -134 355 -128 C 355 -121 347 -118 340 -115 C 298 -97 268 -54 268 -8 C 268 49 307 92 368 109 C 384 113 386 112 388 101 L 438 -197 C 440 -208 439 -208 424 -211 C 408 -214 388 -216 368 -216 C 193 -216 80 -119 80 20 C 80 79 90 158 173 252 C 233 319 279 356 326 394 C 336 402 338 401 340 390 Z M 430 103 C 428 115 429 118 441 117 C 522 110 589 42 589 -46 C 589 -109 551 -160 495 -188 C 483 -194 481 -194 479 -182 Z"
  },
  "fClef": {
    codepoint: 57442,
    advance: 684,
    bBoxSW: [-5, -635],
    bBoxNE: [684, 262],
    path: "M 252 262 C 78 262 0 135 0 39 C 0 -41 42 -110 123 -110 C 186 -110 229 -66 229 -4 C 229 60 182 100 133 100 C 106 100 96 93 83 93 C 70 93 67 101 67 111 C 67 151 127 224 229 224 C 335 224 381 120 381 -37 C 381 -140 359 -260 297 -356 C 237 -449 134 -534 10 -605 C 1 -610 -5 -615 -5 -623 C -5 -629 -1 -635 8 -635 C 13 -635 19 -633 25 -630 C 158 -565 286 -489 392 -375 C 479 -281 531 -159 531 -28 C 531 146 425 262 252 262 Z M 629 180 C 598 180 574 156 574 125 C 574 94 598 70 629 70 C 660 70 684 94 684 125 C 684 156 660 180 629 180 Z M 630 -71 C 599 -71 576 -94 576 -125 C 576 -156 599 -179 630 -179 C 661 -179 684 -156 684 -125 C 684 -94 661 -71 630 -71 Z"
  },
  "cClef": {
    codepoint: 57436,
    advance: 699,
    bBoxSW: [0, -506],
    bBoxNE: [699, 506],
    path: "M 230 482 C 230 496 223 503 209 503 L 208 503 C 194 503 187 496 187 482 L 187 -482 C 187 -496 194 -503 208 -503 L 209 -503 C 223 -503 230 -496 230 -482 L 230 -44 C 230 -36 235 -37 239 -38 C 265 -45 307 -71 328 -184 C 331 -200 337 -209 347 -209 C 358 -209 363 -199 368 -182 C 381 -138 404 -89 475 -89 C 540 -89 558 -153 558 -284 C 558 -415 535 -474 452 -474 C 430 -474 410 -471 394 -466 C 377 -461 367 -454 367 -447 C 367 -442 383 -436 394 -432 C 414 -425 434 -405 434 -367 C 434 -323 405 -298 366 -298 C 323 -298 289 -327 289 -380 C 289 -443 344 -506 463 -506 C 627 -506 699 -391 699 -287 C 699 -149 623 -53 490 -53 C 461 -53 442 -58 429 -62 C 424 -64 418 -65 413 -65 C 409 -65 404 -64 400 -61 C 386 -52 364 -20 364 0 C 364 20 386 52 400 61 C 404 64 409 65 413 65 C 418 65 424 64 429 62 C 442 58 461 53 490 53 C 623 53 699 149 699 287 C 699 391 627 506 463 506 C 344 506 289 443 289 380 C 289 327 323 298 366 298 C 405 298 434 323 434 367 C 434 405 414 425 394 432 C 383 436 367 442 367 447 C 367 454 377 461 394 466 C 410 471 430 474 452 474 C 535 474 558 415 558 284 C 558 153 540 89 475 89 C 404 89 381 138 368 182 C 363 199 358 209 347 209 C 337 209 331 200 328 184 C 307 71 265 45 239 38 C 235 37 230 36 230 44 Z M 21 503 C 7 503 0 496 0 482 L 0 -482 C 0 -496 7 -503 21 -503 L 107 -503 C 121 -503 128 -496 128 -482 L 128 482 C 128 496 121 503 107 503 Z"
  },
  "unpitchedPercussionClef1": {
    codepoint: 57449,
    advance: 382,
    bBoxSW: [0, -250],
    bBoxNE: [382, 250],
    path: "M 160 -235 L 160 235 C 160 243 154 250 146 250 L 14 250 C 6 250 0 243 0 235 L 0 -235 C 0 -243 6 -250 14 -250 L 146 -250 C 154 -250 160 -243 160 -235 Z M 382 235 C 382 243 376 250 368 250 L 236 250 C 228 250 222 243 222 235 L 222 -235 C 222 -243 228 -250 236 -250 L 368 -250 C 376 -250 382 -243 382 -235 Z"
  },
  "4stringTabClef": {
    codepoint: 57454,
    advance: 271,
    bBoxSW: [-3, -508],
    bBoxNE: [272, 504],
    path: "M 258 469 L 258 504 L 11 504 L 11 469 L 115 469 L 115 189 L 155 189 L 155 469 Z M 272 -160 L 162 155 L 110 155 L -3 -160 L 40 -160 L 73 -65 L 195 -65 L 227 -160 Z M 184 -32 L 83 -32 L 135 112 Z M 252 -418 C 252 -380 235 -357 195 -342 C 223 -328 238 -305 238 -273 C 238 -227 205 -193 145 -193 L 17 -193 L 17 -508 L 159 -508 C 216 -508 252 -470 252 -418 Z M 198 -279 C 198 -311 180 -329 135 -329 L 57 -329 L 57 -228 L 135 -228 C 180 -228 198 -247 198 -279 Z M 212 -418 C 212 -449 194 -472 156 -472 L 57 -472 L 57 -364 L 156 -364 C 194 -364 212 -388 212 -418 Z"
  },
  "6stringTabClef": {
    codepoint: 57453,
    advance: 409,
    bBoxSW: [-3, -748],
    bBoxNE: [408, 764],
    path: "M 387 711 L 387 764 L 18 764 L 18 711 L 173 711 L 173 293 L 233 293 L 233 711 Z M 408 -228 L 243 242 L 165 242 L -3 -228 L 61 -228 L 111 -87 L 292 -87 L 341 -228 Z M 276 -36 L 126 -36 L 203 178 Z M 378 -613 C 378 -557 352 -522 292 -499 C 335 -479 357 -444 357 -397 C 357 -328 307 -277 218 -277 L 27 -277 L 27 -748 L 239 -748 C 324 -748 378 -691 378 -613 Z M 297 -405 C 297 -453 270 -480 203 -480 L 87 -480 L 87 -330 L 203 -330 C 270 -330 297 -357 297 -405 Z M 318 -614 C 318 -659 290 -695 234 -695 L 87 -695 L 87 -533 L 234 -533 C 290 -533 318 -568 318 -614 Z"
  },
  "segno": {
    codepoint: 57415,
    advance: 557,
    bBoxSW: [4, -27],
    bBoxNE: [550, 759],
    path: "M 135 665 C 141 665 148 663 151 652 L 153 645 C 160 618 175 559 226 559 C 235 559 244 560 255 564 C 284 574 295 598 295 626 C 295 641 292 657 287 673 C 271 719 204 736 153 736 C 83 736 4 650 4 551 C 4 527 9 502 20 477 C 52 404 197 315 205 312 C 209 310 211 308 211 304 C 211 300 209 295 205 288 C 198 274 54 15 54 15 C 52 11 51 6 51 2 C 51 -8 56 -18 65 -23 C 70 -26 74 -27 79 -27 C 89 -27 99 -21 104 -12 C 104 -12 259 268 262 274 C 262 273 270 279 274 279 C 289 276 489 217 489 122 C 489 83 465 57 433 52 C 431 52 428 51 426 51 C 407 51 390 65 390 96 L 390 107 C 390 145 365 173 337 173 C 333 173 329 172 325 171 C 288 162 254 146 254 106 C 254 102 254 98 255 93 C 262 50 307 -8 375 -8 C 388 -8 402 -6 417 -1 C 497 26 550 91 550 174 C 550 183 549 193 548 203 C 533 313 375 402 363 408 C 351 415 346 419 346 424 C 346 426 347 428 348 430 C 353 438 508 717 508 717 C 511 722 512 726 512 731 C 512 741 506 751 497 756 C 493 758 488 759 484 759 C 474 759 464 754 459 745 C 459 745 300 458 294 449 C 291 444 289 441 285 441 C 282 441 279 442 275 444 C 266 447 115 505 89 550 C 83 561 75 582 75 603 C 75 630 87 658 129 665 Z M 415 466 C 415 435 441 409 472 409 C 504 409 529 435 529 466 C 529 498 504 523 472 523 C 441 523 415 498 415 466 Z M 140 264 C 140 295 115 321 83 321 C 52 321 26 295 26 264 C 26 232 52 207 83 207 C 115 207 140 232 140 264 Z"
  },
  "coda": {
    codepoint: 57416,
    advance: 954,
    bBoxSW: [-4, -158],
    bBoxNE: [955, 898],
    path: "M 937 400 L 818 400 C 808 588 668 739 506 752 L 506 881 C 506 894 495 898 482 898 C 469 898 458 894 458 881 L 458 752 C 296 739 157 589 146 400 L 14 400 C 0 400 -4 389 -4 376 C -4 363 0 352 14 352 L 146 352 C 157 165 296 13 458 0 L 458 -140 C 458 -154 469 -158 482 -158 C 495 -158 506 -154 506 -140 L 506 0 C 668 13 808 165 818 352 L 937 352 C 951 352 955 363 955 376 C 955 389 951 400 937 400 Z M 653 400 L 506 400 L 506 696 C 646 684 653 562 653 400 Z M 458 696 L 458 400 L 316 400 C 316 562 316 684 458 696 Z M 316 352 L 458 352 L 458 48 C 329 63 317 198 316 352 Z M 506 48 L 506 352 L 653 352 C 650 199 631 63 506 48 Z"
  },
  "articStaccatoAbove": {
    codepoint: 58530,
    advance: 84,
    bBoxSW: [0, 0],
    bBoxNE: [84, 84],
    path: "M 84 42 C 84 65 65 84 42 84 C 19 84 0 65 0 42 C 0 19 19 0 42 0 C 65 0 84 19 84 42 Z"
  },
  "articStaccatoBelow": {
    codepoint: 58531,
    advance: 84,
    bBoxSW: [0, -84],
    bBoxNE: [84, 0],
    path: "M 84 -42 C 84 -19 65 0 42 0 C 19 0 0 -19 0 -42 C 0 -65 19 -84 42 -84 C 65 -84 84 -65 84 -42 Z"
  },
  "articStaccatissimoAbove": {
    codepoint: 58534,
    advance: 102,
    bBoxSW: [1, -2],
    bBoxNE: [100, 293],
    path: "M 50 293 C 24 293 2 284 1 271 C 1 256 27 -2 50 -2 C 75 -2 100 247 100 270 C 100 285 77 293 50 293 Z"
  },
  "articStaccatissimoBelow": {
    codepoint: 58535,
    advance: 102,
    bBoxSW: [1, -295],
    bBoxNE: [100, 0],
    path: "M 50 -295 C 77 -295 100 -287 100 -272 C 100 -249 75 0 50 0 C 27 0 1 -258 1 -273 C 2 -286 24 -295 50 -295 Z"
  },
  "articAccentAbove": {
    codepoint: 58528,
    advance: 339,
    bBoxSW: [0, 1],
    bBoxNE: [339, 245],
    path: "M 326 105 C 339 108 339 115 339 123 C 339 131 339 137 326 141 L 26 243 C 22 244 18 245 17 245 C 8 245 5 239 2 231 C 1 227 0 224 0 221 C 0 216 3 211 14 207 C 14 207 230 134 240 130 C 245 129 247 126 247 123 C 247 120 245 118 239 116 C 228 113 14 40 14 40 C 3 35 0 30 0 25 C 0 22 1 19 2 16 C 5 9 9 1 16 1 C 17 1 19 1 20 2 Z"
  },
  "articAccentBelow": {
    codepoint: 58529,
    advance: 339,
    bBoxSW: [0, -244],
    bBoxNE: [339, 0],
    path: "M 326 -140 C 339 -137 339 -130 339 -122 C 339 -114 339 -108 326 -104 L 26 -2 C 22 -1 18 0 17 0 C 8 0 5 -6 2 -14 C 1 -18 0 -21 0 -24 C 0 -29 3 -34 14 -38 C 14 -38 230 -111 240 -115 C 245 -116 247 -119 247 -122 C 247 -125 245 -127 239 -129 C 228 -132 14 -205 14 -205 C 3 -210 0 -215 0 -220 C 0 -223 1 -226 2 -229 C 5 -236 9 -244 16 -244 C 17 -244 19 -244 20 -243 Z"
  },
  "articMarcatoAbove": {
    codepoint: 58540,
    advance: 236,
    bBoxSW: [-1, -1],
    bBoxNE: [235, 253],
    path: "M 126 247 C 123 251 120 253 116 253 C 109 253 106 247 106 247 L 0 16 C -1 14 -1 13 -1 11 C -1 6 1 1 6 0 C 7 -1 10 -1 11 -1 C 15 -1 20 1 22 6 C 22 6 76 125 78 129 C 79 131 80 132 82 132 C 84 132 86 131 88 129 C 89 125 145 6 145 6 C 148 2 152 0 156 0 L 224 0 C 231 1 235 5 235 11 C 235 13 235 15 234 16 Z"
  },
  "articMarcatoBelow": {
    codepoint: 58541,
    advance: 236,
    bBoxSW: [-1, -254],
    bBoxNE: [235, 0],
    path: "M 108 -248 C 111 -252 114 -254 118 -254 C 125 -254 128 -248 128 -248 L 234 -17 C 235 -15 235 -14 235 -12 C 235 -7 233 -2 228 -1 C 227 0 224 0 223 0 C 219 0 214 -2 212 -7 C 212 -7 158 -126 156 -130 C 155 -132 154 -133 152 -133 C 150 -133 148 -132 146 -130 C 145 -126 89 -7 89 -7 C 86 -3 82 -1 78 -1 L 10 -1 C 3 -2 -1 -6 -1 -12 C -1 -14 -1 -16 0 -17 Z"
  },
  "articTenutoAbove": {
    codepoint: 58532,
    advance: 338,
    bBoxSW: [-1, 0],
    bBoxNE: [338, 48],
    path: "M 314 0 C 337 0 338 11 338 24 C 338 37 338 48 314 48 L 23 48 C -1 48 -1 37 -1 24 C -1 11 -1 0 23 0 Z"
  },
  "articTenutoBelow": {
    codepoint: 58533,
    advance: 338,
    bBoxSW: [-1, -48],
    bBoxNE: [338, 0],
    path: "M 314 -48 C 337 -48 338 -37 338 -24 C 338 -11 338 0 314 0 L 23 0 C -1 0 -1 -11 -1 -24 C -1 -37 -1 -48 23 -48 Z"
  },
  "pluckedSnapPizzicatoAbove": {
    codepoint: 58929,
    advance: 200,
    bBoxSW: [0, 0],
    bBoxNE: [200, 300],
    path: "M 0 100 C 0 44 45 0 100 0 C 155 0 200 44 200 100 C 200 149 163 191 116 198 L 116 300 L 84 300 L 84 198 C 36 191 0 149 0 100 Z M 84 171 L 84 100 L 116 100 L 116 171 C 148 164 173 134 173 100 C 173 59 140 27 100 27 C 59 27 27 59 27 100 C 27 134 51 164 84 171 Z"
  },
  "pluckedSnapPizzicatoBelow": {
    codepoint: 58928,
    advance: 200,
    bBoxSW: [0, 0],
    bBoxNE: [200, 300],
    path: "M 200 200 C 200 256 155 300 100 300 C 45 300 0 256 0 200 C 0 150 36 109 84 101 L 84 0 L 116 0 L 116 101 C 163 109 200 150 200 200 Z M 116 129 L 116 200 L 84 200 L 84 129 C 52 136 27 165 27 200 C 27 241 60 273 100 273 C 141 273 173 241 173 200 C 173 165 149 136 116 129 Z"
  },
  "flag8thUp": {
    codepoint: 57920,
    advance: 264,
    bBoxSW: [0, -810],
    bBoxNE: [264, 9],
    path: "M 238 -790 C 238 -790 264 -695 264 -617 C 264 -492 212 -374 149 -274 C 98 -195 56 -109 40 -13 C 37 3 29 9 19 9 C 8 9 0 6 0 -6 L 0 -245 C 66 -257 161 -393 197 -478 C 212 -512 221 -569 221 -628 C 221 -673 214 -720 197 -765 C 195 -771 194 -776 194 -780 C 194 -796 204 -805 210 -809 C 211 -810 213 -810 215 -810 C 222 -810 234 -804 238 -790 Z"
  },
  "flag16thUp": {
    codepoint: 57922,
    advance: 279,
    bBoxSW: [0, -813],
    bBoxNE: [279, 2],
    path: "M 272 -796 C 276 -791 279 -734 279 -686 L 279 -664 C 279 -622 268 -581 250 -544 C 250 -541 249 -539 249 -535 C 249 -533 249 -531 250 -528 C 253 -522 275 -462 275 -401 C 275 -388 274 -377 272 -365 C 262 -297 236 -269 164 -191 C 110 -133 54 -117 37 -11 C 35 0 23 2 17 2 C 11 2 0 -1 0 -8 L 0 -396 L 5 -396 C 67 -398 138 -400 207 -540 C 230 -588 239 -637 239 -689 C 239 -718 236 -748 231 -778 C 230 -782 230 -784 230 -787 C 230 -801 237 -809 244 -811 C 247 -812 249 -813 252 -813 C 259 -813 266 -809 272 -796 Z M 209 -459 C 193 -434 176 -414 155 -390 C 108 -336 62 -312 41 -230 C 40 -229 40 -228 40 -227 C 40 -223 46 -217 54 -217 L 62 -217 C 123 -217 177 -273 210 -322 C 228 -348 237 -379 237 -411 C 237 -418 237 -424 236 -431 C 234 -439 234 -449 229 -457 C 228 -460 221 -463 216 -463 C 213 -463 211 -462 209 -459 Z"
  },
  "flag32ndUp": {
    codepoint: 57924,
    advance: 262,
    bBoxSW: [0, -812],
    bBoxNE: [261, 149],
    path: "M 260 -673 C 258 -634 249 -596 234 -560 C 233 -558 233 -556 233 -553 C 233 -551 233 -549 234 -547 C 236 -540 257 -485 257 -428 C 257 -416 256 -405 254 -393 C 250 -370 244 -352 236 -335 C 245 -309 256 -268 256 -229 C 256 -219 256 -210 254 -201 C 243 -140 220 -113 153 -40 C 103 14 49 30 32 130 C 31 139 24 149 14 149 C 8 149 0 144 0 137 L 0 -423 L 5 -423 C 63 -425 129 -427 193 -557 C 215 -601 224 -646 224 -694 C 224 -722 221 -750 216 -779 C 216 -782 215 -784 215 -786 C 215 -798 221 -807 228 -810 C 230 -811 232 -812 234 -812 C 240 -812 247 -807 254 -796 C 257 -790 261 -744 261 -701 C 261 -691 260 -682 260 -673 Z M 208 -181 C 219 -201 223 -216 223 -229 C 223 -237 221 -243 220 -250 C 218 -260 213 -277 208 -294 C 194 -276 176 -257 153 -232 C 104 -178 55 -161 39 -64 C 94 -64 153 -88 208 -181 Z M 219 -456 C 217 -464 217 -472 214 -479 C 213 -482 208 -485 203 -485 C 200 -485 197 -484 196 -481 C 181 -459 167 -442 150 -422 L 145 -417 C 102 -366 61 -344 39 -271 C 37 -264 42 -255 51 -255 C 114 -255 165 -306 196 -352 C 212 -376 221 -403 221 -432 C 221 -440 220 -448 219 -456 Z"
  },
  "flag64thUp": {
    codepoint: 57926,
    advance: 262,
    bBoxSW: [0, -812],
    bBoxNE: [261, 347],
    path: "M 260 -673 C 258 -634 249 -596 234 -560 C 233 -558 233 -556 233 -553 C 233 -551 233 -549 234 -547 C 236 -540 257 -485 257 -428 C 257 -416 256 -405 254 -393 C 250 -370 244 -352 236 -335 C 245 -309 256 -268 256 -229 C 256 -219 256 -210 254 -201 C 250 -178 244 -159 234 -141 C 243 -116 256 -72 256 -30 C 256 -21 255 -12 254 -3 C 243 58 220 85 153 158 C 103 212 49 228 32 328 C 31 337 22 347 14 347 C 7 347 0 342 0 335 L 0 -423 L 5 -423 C 63 -425 129 -427 193 -557 C 215 -601 224 -646 224 -694 C 224 -722 221 -750 216 -779 C 216 -782 215 -784 215 -786 C 215 -798 221 -807 228 -810 C 230 -811 232 -812 234 -812 C 240 -812 247 -807 254 -796 C 257 -790 261 -744 261 -701 C 261 -691 260 -682 260 -673 Z M 208 17 C 219 -3 223 -18 223 -31 C 223 -39 221 -45 220 -52 L 207 -101 C 193 -84 176 -65 153 -40 C 103 14 57 30 40 130 C 40 131 40 133 39 134 C 96 134 153 109 208 17 Z M 208 -181 C 219 -201 223 -216 223 -229 C 223 -237 221 -243 220 -250 C 218 -260 213 -277 208 -294 C 194 -276 176 -257 153 -232 C 104 -178 55 -161 39 -64 C 94 -64 153 -88 208 -181 Z M 219 -456 C 217 -464 217 -472 214 -479 C 213 -482 208 -485 203 -485 C 200 -485 197 -484 196 -481 C 181 -459 167 -442 150 -422 L 145 -417 C 102 -366 58 -345 38 -268 C 36 -261 44 -255 51 -255 C 114 -255 165 -306 196 -352 C 212 -376 221 -403 221 -432 C 221 -440 220 -448 219 -456 Z"
  },
  "flag128thUp": {
    codepoint: 57928,
    advance: 259,
    bBoxSW: [0, -812],
    bBoxNE: [261, 533],
    path: "M 260 -673 C 258 -634 249 -596 234 -560 C 233 -558 233 -556 233 -553 C 233 -551 233 -549 234 -547 C 236 -540 257 -485 257 -428 C 257 -416 256 -405 254 -393 C 250 -370 244 -352 236 -335 C 245 -309 256 -268 256 -229 C 256 -219 256 -210 254 -201 C 250 -178 244 -159 234 -141 C 243 -116 256 -72 256 -30 C 256 -21 255 -12 254 -3 C 250 18 245 35 237 52 C 246 77 256 116 256 154 C 256 164 256 174 254 183 C 243 244 220 271 153 344 C 103 398 49 414 32 514 C 31 523 24 533 15 533 C 7 533 0 528 0 521 L 0 -423 L 5 -423 C 63 -425 129 -427 193 -557 C 215 -601 224 -646 224 -694 C 224 -722 221 -750 216 -779 C 216 -782 215 -784 215 -786 C 215 -798 221 -807 228 -810 C 230 -811 232 -812 234 -812 C 240 -812 247 -807 254 -796 C 257 -790 261 -744 261 -701 C 261 -691 260 -682 260 -673 Z M 208 203 C 219 183 223 168 223 155 C 223 147 221 141 220 134 C 218 125 214 110 209 94 C 195 112 177 132 153 158 C 105 211 55 227 38 320 C 93 320 153 296 208 203 Z M 208 17 C 219 -3 223 -18 223 -31 C 223 -39 221 -45 220 -52 L 207 -101 C 193 -84 176 -65 153 -40 C 103 14 56 30 39 130 C 39 131 39 133 38 134 C 95 134 153 109 208 17 Z M 208 -181 C 219 -201 223 -216 223 -229 C 223 -237 221 -243 220 -250 C 218 -260 213 -277 208 -294 C 194 -276 176 -257 153 -232 C 104 -178 55 -161 39 -64 C 94 -64 153 -88 208 -181 Z M 219 -456 C 217 -464 217 -472 214 -479 C 213 -482 208 -485 203 -485 C 200 -485 197 -484 196 -481 C 181 -459 167 -442 150 -422 L 145 -417 C 102 -366 58 -345 38 -268 C 37 -261 43 -255 51 -255 C 114 -255 165 -306 196 -352 C 212 -376 221 -403 221 -432 C 221 -440 220 -448 219 -456 Z"
  },
  "flag8thDown": {
    codepoint: 57921,
    advance: 306,
    bBoxSW: [0, -14],
    bBoxNE: [306, 808],
    path: "M 240 760 C 254 718 261 668 261 623 C 261 564 236 480 221 446 C 184 362 134 281 0 236 L 0 1 C 0 -9 8 -14 16 -14 C 25 -14 38 -8 40 8 C 57 103 131 190 182 269 C 245 368 306 487 306 612 C 306 690 286 761 278 793 C 275 804 269 808 262 808 C 250 808 237 796 237 777 C 237 772 238 766 240 760 Z"
  },
  "flag16thDown": {
    codepoint: 57923,
    advance: 292,
    bBoxSW: [0, -9],
    bBoxNE: [291, 812.006],
    path: "M 240 786 C 246 754 249 720 249 687 C 249 634 240 581 217 533 C 148 393 67 390 5 388 L 0 388 L 0 1 C 0 -4 7 -9 17 -9 C 24 -9 35 -7 37 4 C 61 158 258 201 282 358 C 284 369 285 381 285 394 C 285 455 263 515 260 521 C 259 523 259 525 259 528 C 259 532 260 534 260 537 C 282 583 291 637 291 691 C 291 725 287 759 281 790 C 276 813 269 812 257 812 C 245 811 237 803 240 786 Z M 226 456 C 231 456 238 453 239 449 C 244 442 244 432 246 424 C 247 417 247 410 247 404 C 247 371 238 341 220 315 C 187 266 123 210 62 210 L 54 210 C 46 210 40 215 40 220 C 40 221 40 222 41 223 C 62 305 118 328 165 383 C 186 406 203 426 219 452 C 221 455 223 456 226 456 Z"
  },
  "flag32ndDown": {
    codepoint: 57925,
    advance: 274,
    bBoxSW: [0, -172],
    bBoxNE: [273, 812],
    path: "M 273 676 C 273 726 256 789 252 796 C 245 808 238 812 231 812 C 229 812 227 812 225 811 C 218 808 211 798 211 785 C 211 783 212 781 212 778 C 220 733 232 702 232 668 C 232 640 224 611 201 570 C 125 434 61 432 0 430 L 0 -159 C 0 -168 6 -172 14 -172 C 24 -172 32 -161 33 -152 C 50 -48 107 -32 159 25 C 229 101 253 129 264 193 C 266 202 266 212 266 222 C 266 265 253 309 244 336 C 254 354 260 374 264 398 C 266 411 267 424 267 437 C 267 489 251 532 247 542 C 247 545 244 548 244 551 C 244 553 245 555 247 558 L 251 565 C 264 590 269 601 273 665 Z M 39 268 C 60 348 106 370 151 423 C 171 446 187 465 203 490 C 205 493 208 494 211 494 C 216 494 222 491 223 488 C 226 481 226 473 228 465 C 229 457 230 448 230 440 C 230 410 220 381 203 356 C 172 308 119 255 57 255 L 52 255 C 43 255 39 263 39 268 Z M 229 243 C 230 236 232 230 232 222 C 232 209 228 193 216 172 C 159 76 98 50 41 50 C 39 51 39 52 39 53 C 56 157 107 173 159 230 C 183 256 201 276 215 294 C 221 275 226 254 229 243 Z"
  },
  "flag64thDown": {
    codepoint: 57927,
    advance: 275,
    bBoxSW: [0, -376],
    bBoxNE: [273, 812],
    path: "M 273 676 C 273 726 256 789 252 796 C 245 808 238 812 231 812 C 229 812 227 812 225 811 C 218 808 211 798 211 785 C 211 783 212 781 212 778 C 220 733 232 702 232 668 C 232 640 224 611 201 570 C 125 434 61 432 0 430 L 0 -363 C 0 -370 6 -376 14 -376 C 24 -376 32 -365 33 -356 C 50 -252 107 -236 159 -179 C 229 -103 253 -75 264 -11 C 266 -1 267 9 267 19 C 267 61 254 105 244 131 C 254 150 260 169 264 193 C 266 202 266 212 266 222 C 266 265 253 309 244 336 C 254 354 260 374 264 398 C 266 411 267 424 267 437 C 267 489 251 532 247 542 C 247 545 244 548 244 551 C 244 553 245 555 247 558 L 251 565 C 264 590 269 601 273 665 Z M 39 268 C 60 348 106 370 151 423 C 171 446 187 465 203 490 C 205 493 208 494 211 494 C 216 494 222 491 223 488 C 226 481 226 473 228 465 C 229 457 230 448 230 440 C 230 410 220 381 203 356 C 172 308 119 255 57 255 L 52 255 C 43 255 39 263 39 268 Z M 229 243 C 230 236 232 230 232 222 C 232 209 228 193 216 172 C 159 76 98 50 41 50 C 39 51 39 52 39 53 C 56 157 107 173 159 230 C 183 256 201 276 215 294 C 221 275 226 254 229 243 Z M 229 39 C 230 32 232 26 232 18 C 232 5 228 -11 216 -32 C 159 -128 95 -154 39 -154 C 52 -60 101 -38 159 25 C 183 51 201 71 216 89 Z"
  },
  "flag128thDown": {
    codepoint: 57929,
    advance: 275,
    bBoxSW: [0, -580],
    bBoxNE: [273, 812],
    path: "M 273 676 C 273 726 256 789 252 796 C 245 808 238 812 231 812 C 229 812 227 812 225 811 C 218 808 211 798 211 785 C 211 783 212 781 212 778 C 220 733 232 702 232 668 C 232 640 224 611 201 570 C 125 434 61 432 0 430 L 0 -567 C 0 -575 5 -580 14 -580 C 23 -580 32 -569 33 -560 C 50 -456 107 -440 159 -383 C 229 -307 253 -279 264 -215 C 266 -205 267 -195 267 -185 C 267 -143 254 -99 244 -73 C 254 -54 260 -35 264 -11 C 266 -1 267 9 267 19 C 267 61 254 105 244 131 C 254 150 260 169 264 193 C 266 202 266 212 266 222 C 266 265 253 309 244 336 C 254 354 260 374 264 398 C 266 411 267 424 267 437 C 267 489 251 532 247 542 C 247 545 244 548 244 551 C 244 553 245 555 247 558 L 251 565 C 264 590 269 601 273 665 Z M 39 268 C 60 348 106 370 151 423 C 171 446 187 465 203 490 C 205 493 208 494 211 494 C 216 494 222 491 223 488 C 226 481 226 473 228 465 C 229 457 230 448 230 440 C 230 410 220 381 203 356 C 172 308 119 255 57 255 L 52 255 C 43 255 39 263 39 268 Z M 229 243 C 230 236 232 230 232 222 C 232 209 228 193 216 172 C 159 76 98 50 41 50 C 39 51 39 52 39 53 C 56 157 107 173 159 230 C 183 256 201 276 215 294 C 221 275 226 254 229 243 Z M 229 39 C 230 32 232 26 232 18 C 232 5 228 -11 216 -32 C 159 -128 95 -154 39 -154 C 52 -60 101 -38 159 25 C 183 51 201 71 216 89 Z M 229 -165 C 230 -172 232 -178 232 -186 C 232 -199 228 -215 216 -236 C 159 -332 95 -358 39 -358 C 52 -264 101 -242 159 -179 C 183 -153 201 -133 216 -115 Z"
  },
  "timeSig0": {
    codepoint: 57472,
    advance: 470,
    bBoxSW: [20, -250],
    bBoxNE: [450, 251],
    path: "M 450 0 C 450 139 354 251 235 251 C 116 251 20 139 20 0 C 20 -138 116 -250 235 -250 C 354 -250 450 -138 450 0 Z M 235 220 C 276 220 310 125 310 7 C 310 -110 276 -205 235 -205 C 193 -205 160 -110 160 7 C 160 125 193 220 235 220 Z"
  },
  "timeSig1": {
    codepoint: 57473,
    advance: 334,
    bBoxSW: [20, -250],
    bBoxNE: [314, 251],
    path: "M 24 13 C 24 13 20 7 20 0 C 20 -5 23 -11 31 -14 C 35 -15 39 -16 40 -16 C 50 -16 54 -7 54 -7 C 54 -7 97 62 108 81 C 112 88 116 91 118 91 C 122 91 124 83 124 77 L 124 -181 C 124 -204 101 -219 80 -219 C 73 -219 63 -222 63 -234 C 63 -245 72 -250 85 -250 L 298 -250 C 314 -250 314 -234 314 -234 C 314 -234 314 -219 299 -219 C 285 -219 267 -201 267 -184 L 267 228 C 267 244 261 250 247 251 C 233 251 208 247 195 247 C 176 247 158 248 143 250 C 141 250 139 251 138 251 C 128 251 124 241 120 232 Z"
  },
  "timeSig2": {
    codepoint: 57474,
    advance: 446,
    bBoxSW: [20, -257],
    bBoxNE: [426, 254],
    path: "M 421 -91 C 421 -79 416 -77 409 -77 C 401 -77 398 -81 396 -87 C 396 -88 395 -89 395 -90 C 385 -114 377 -133 356 -133 C 351 -133 346 -132 339 -130 C 326 -125 319 -124 309 -119 C 289 -111 242 -95 201 -95 C 188 -95 175 -97 164 -101 C 186 -65 271 -35 293 -29 C 308 -25 350 -17 383 10 C 407 29 426 58 426 102 C 426 149 406 183 380 205 C 329 248 251 254 229 254 C 202 254 168 253 142 247 C 107 240 72 219 48 191 C 31 170 20 145 20 118 C 20 104 23 90 29 75 C 44 44 75 20 111 20 C 172 20 181 83 181 108 C 181 168 112 171 112 191 C 114 205 132 229 191 229 C 280 229 281 162 281 133 C 281 95 269 60 247 31 C 211 -17 183 -41 134 -71 C 79 -106 40 -155 23 -218 C 23 -220 22 -222 22 -224 C 22 -235 29 -248 40 -255 C 43 -257 46 -257 48 -257 C 70 -257 82 -196 141 -196 C 181 -196 196 -250 285 -250 C 328 -250 405 -246 421 -91 Z"
  },
  "timeSig3": {
    codepoint: 57475,
    advance: 421,
    bBoxSW: [20, -251],
    bBoxNE: [401, 249],
    path: "M 213 248 C 208 248 203 249 198 249 C 112 249 26 192 26 139 C 26 106 45 62 107 58 L 112 58 C 156 58 178 90 178 123 L 178 131 C 175 168 150 170 145 172 C 140 174 125 172 125 186 L 125 190 C 127 207 158 215 167 215 C 252 215 260 162 260 138 L 260 131 C 260 57 201 28 138 25 C 128 24 114 19 114 8 C 114 -4 131 -4 139 -4 C 254 -4 263 -82 263 -95 C 263 -201 209 -213 187 -213 C 183 -213 179 -212 178 -212 C 170 -211 151 -211 150 -196 L 150 -191 C 150 -169 172 -154 173 -125 C 173 -115 172 -104 168 -94 C 157 -69 128 -53 101 -53 C 97 -53 94 -53 90 -54 C 73 -57 54 -67 42 -80 C 25 -95 20 -119 20 -141 C 22 -219 93 -249 191 -251 L 200 -251 C 299 -251 401 -200 401 -112 L 401 -105 C 400 -91 398 -77 392 -64 C 388 -54 381 -44 373 -35 C 367 -27 359 -20 349 -14 L 328 -2 L 295 7 C 290 8 287 8 285 12 C 284 14 284 15 284 17 C 284 21 285 25 288 26 C 299 29 310 30 319 35 C 334 42 347 49 358 62 C 374 80 380 103 380 126 C 380 218 255 245 213 248 Z"
  },
  "timeSig4": {
    codepoint: 57476,
    advance: 470,
    bBoxSW: [20, -250],
    bBoxNE: [450, 251],
    path: "M 362 -74 L 362 140 C 362 148 361 157 350 157 C 341 157 336 155 330 148 L 235 33 C 231 28 226 22 226 10 L 226 -74 L 91 -74 C 171 -6 331 221 334 232 C 334 234 335 235 335 237 C 335 245 328 251 320 251 C 311 251 270 249 252 249 C 234 249 189 251 181 251 C 172 251 158 248 158 232 C 158 108 60 -31 30 -73 L 24 -81 C 24 -82 23 -83 23 -84 C 21 -88 20 -92 20 -95 C 20 -105 28 -112 40 -112 L 226 -112 L 226 -175 C 226 -202 204 -210 186 -210 C 170 -210 163 -219 163 -229 C 163 -239 167 -250 182 -250 L 395 -250 C 405 -250 415 -243 415 -229 C 415 -215 403 -209 393 -209 C 383 -209 362 -203 362 -171 L 362 -112 L 435 -112 C 445 -112 450 -105 450 -93 C 450 -81 446 -74 435 -74 Z"
  },
  "timeSig5": {
    codepoint: 57477,
    advance: 403,
    bBoxSW: [20, -251],
    bBoxNE: [383, 246],
    path: "M 76 59 C 76 59 80 115 81 124 C 82 132 87 137 96 137 L 100 137 C 110 135 157 128 198 128 C 337 128 342 208 342 224 C 342 237 339 245 328 245 C 315 245 237 236 205 236 C 173 236 87 244 70 246 C 52 246 47 237 46 229 L 35 7 L 35 5 C 35 -8 45 -10 55 -10 C 65 -10 66 -1 77 10 C 87 20 111 43 145 43 C 179 43 248 24 248 -87 C 248 -197 189 -211 163 -211 C 155 -211 147 -211 140 -208 C 135 -205 129 -201 128 -194 C 128 -187 135 -183 140 -180 C 163 -166 178 -141 178 -113 C 178 -69 143 -35 100 -35 C 46 -35 24 -74 21 -109 C 20 -115 20 -121 20 -127 C 20 -210 74 -251 197 -251 C 317 -251 383 -177 383 -87 C 383 4 309 78 218 78 C 160 78 117 68 85 49 C 83 48 81 48 80 48 C 76 48 76 52 76 55 Z"
  },
  "timeSig6": {
    codepoint: 57478,
    advance: 434,
    bBoxSW: [20, -249],
    bBoxNE: [414, 251],
    path: "M 260 100 C 272 88 289 83 305 83 C 313 83 322 85 330 87 C 361 95 385 127 385 159 C 385 163 385 166 384 170 C 379 203 351 227 321 238 C 297 248 268 251 242 251 C 166 250 95 213 59 145 C 37 103 20 50 20 3 L 20 -1 C 21 -47 29 -99 51 -139 C 72 -177 106 -218 145 -235 C 170 -246 200 -249 225 -249 C 270 -249 320 -242 356 -213 C 391 -185 414 -140 414 -95 C 414 -39 384 -5 352 19 C 325 39 294 50 263 50 C 231 50 198 38 172 15 C 170 13 168 13 166 13 C 160 13 157 21 157 37 C 160 222 219 227 240 227 C 260 227 273 222 273 212 C 273 198 254 186 248 174 C 243 165 241 155 241 145 C 241 130 246 115 256 104 C 257 102 259 101 260 100 Z M 222 2 C 254 2 281 -48 281 -110 C 281 -172 254 -222 222 -222 C 190 -222 164 -172 164 -110 C 164 -48 190 2 222 2 Z"
  },
  "timeSig7": {
    codepoint: 57479,
    advance: 441,
    bBoxSW: [20, -250],
    bBoxNE: [421, 249],
    path: "M 421 204 C 421 231 421 244 404 244 C 403 244 387 240 383 233 C 376 221 362 164 337 164 C 312 164 265 249 182 249 C 124 249 109 226 95 213 C 81 200 75 196 68 195 C 60 195 47 209 42 219 C 40 223 35 226 30 226 C 25 226 20 223 20 214 L 20 49 C 20 49 21 33 31 33 C 39 33 42 42 46 53 C 56 78 69 136 114 136 C 154 136 202 61 260 61 C 288 61 302 76 310 82 C 313 84 317 86 319 86 C 323 86 325 83 326 77 C 326 49 249 -7 189 -78 C 151 -122 120 -180 120 -219 C 120 -240 120 -250 139 -250 C 157 -250 179 -241 204 -241 C 229 -241 276 -250 286 -250 C 296 -250 302 -242 302 -213 C 302 -46 421 97 421 200 Z"
  },
  "timeSig8": {
    codepoint: 57480,
    advance: 436,
    bBoxSW: [20, -259],
    bBoxNE: [416, 259],
    path: "M 334 36 C 370 59 394 92 394 142 C 394 244 247 259 220 259 C 104 259 25 206 25 122 C 25 53 64 16 112 -11 C 60 -36 20 -69 20 -132 C 20 -219 110 -259 209 -259 C 309 -259 416 -216 416 -81 C 416 -21 381 12 334 36 Z M 282 59 C 202 87 117 104 117 167 C 117 209 174 230 218 230 C 250 230 335 214 335 144 C 335 104 315 78 282 59 Z M 205 -226 C 138 -226 77 -192 77 -127 C 77 -87 112 -50 156 -33 C 229 -65 303 -86 303 -152 C 303 -192 272 -226 205 -226 Z"
  },
  "timeSig9": {
    codepoint: 57481,
    advance: 434,
    bBoxSW: [20, -249],
    bBoxNE: [414, 251],
    path: "M 174 -98 C 162 -86 145 -81 129 -81 C 121 -81 112 -83 104 -85 C 73 -93 49 -125 49 -157 C 49 -161 49 -164 50 -168 C 55 -201 83 -225 113 -236 C 137 -246 166 -249 192 -249 C 268 -248 339 -211 375 -143 C 397 -101 414 -48 414 -1 L 414 3 C 413 49 405 101 383 141 C 362 179 328 220 289 237 C 264 248 234 251 209 251 C 164 251 114 244 78 215 C 43 187 20 142 20 97 C 20 41 50 7 82 -17 C 109 -37 140 -48 171 -48 C 203 -48 236 -36 262 -13 C 264 -11 266 -11 268 -11 C 274 -11 277 -19 277 -35 C 274 -220 215 -225 194 -225 C 174 -225 161 -220 161 -210 C 161 -196 180 -184 186 -172 C 191 -163 193 -153 193 -143 C 193 -128 188 -113 178 -102 C 177 -100 175 -99 174 -98 Z M 212 0 C 180 0 153 50 153 112 C 153 174 180 224 212 224 C 244 224 270 174 270 112 C 270 50 244 0 212 0 Z"
  }
};

// dist/glyphs/smufl.js
function smuflGlyphNames() {
  return Object.keys(SMUFL_GLYPH_DATA);
}
function hasSmuflGlyph(name) {
  return Object.prototype.hasOwnProperty.call(SMUFL_GLYPH_DATA, name);
}
function smuflGlyph(name) {
  return hasSmuflGlyph(name) ? SMUFL_GLYPH_DATA[name] : void 0;
}
function requireSmuflGlyph(name) {
  const glyph = smuflGlyph(name);
  if (glyph === void 0)
    throw new Error(`Unknown SMuFL glyph: ${name}`);
  return glyph;
}
function smuflAnchors(name) {
  return SMUFL_ANCHORS[name];
}
function smuflAnchor(name, anchor) {
  return SMUFL_ANCHORS[name]?.[anchor];
}
function smuflGlyphMetrics(name) {
  const glyph = requireSmuflGlyph(name);
  return {
    width: (glyph.bBoxNE[0] - glyph.bBoxSW[0]) / SMUFL_UNITS_PER_STAFF_SPACE,
    height: (glyph.bBoxNE[1] - glyph.bBoxSW[1]) / SMUFL_UNITS_PER_STAFF_SPACE,
    advance: glyph.advance / SMUFL_UNITS_PER_STAFF_SPACE
  };
}
function placeSmuflGlyph(name, rect) {
  const glyph = requireSmuflGlyph(name);
  const [southWestX, southWestY] = glyph.bBoxSW;
  const [northEastX, northEastY] = glyph.bBoxNE;
  const glyphWidth = northEastX - southWestX;
  const glyphHeight = northEastY - southWestY;
  const scaleX = glyphWidth === 0 ? 1 : rect.width / glyphWidth;
  const scaleY = glyphHeight === 0 ? 1 : rect.height / glyphHeight;
  const translateX = rect.x - southWestX * scaleX;
  const translateY = rect.y + northEastY * scaleY;
  return {
    d: glyph.path,
    transform: `translate(${formatNumber(translateX)} ${formatNumber(translateY)}) scale(${formatNumber(scaleX)} ${formatNumber(-scaleY)})`
  };
}
function placeSmuflGlyphAtOrigin(name, originX, originY, staffSpace) {
  const glyph = requireSmuflGlyph(name);
  const scale = staffSpace / SMUFL_UNITS_PER_STAFF_SPACE;
  const [southWestX, southWestY] = glyph.bBoxSW;
  const [northEastX, northEastY] = glyph.bBoxNE;
  return {
    d: glyph.path,
    transform: `translate(${formatNumber(originX)} ${formatNumber(originY)}) scale(${formatNumber(scale)} ${formatNumber(-scale)})`,
    bounds: {
      x: originX + southWestX * scale,
      y: originY - northEastY * scale,
      width: (northEastX - southWestX) * scale,
      height: (northEastY - southWestY) * scale
    }
  };
}
function noteheadGlyphName(shape, filled, whole) {
  const suffix = whole ? "Whole" : filled ? "Black" : "Half";
  if (shape === "x")
    return `noteheadX${suffix}`;
  if (shape === "diamond")
    return `noteheadDiamond${suffix}`;
  if (shape === "triangle")
    return `noteheadTriangleUp${suffix}`;
  if (shape === "square")
    return filled ? "noteheadSquareBlack" : "noteheadSquareWhite";
  return whole ? "noteheadWhole" : filled ? "noteheadBlack" : "noteheadHalf";
}
function restGlyphName(durationValue2) {
  if (durationValue2 >= 1)
    return "restWhole";
  if (durationValue2 >= 0.5)
    return "restHalf";
  if (durationValue2 >= 0.25)
    return "restQuarter";
  if (durationValue2 >= 0.125)
    return "rest8th";
  if (durationValue2 >= 0.0625)
    return "rest16th";
  if (durationValue2 >= 0.03125)
    return "rest32nd";
  if (durationValue2 >= 0.015625)
    return "rest64th";
  return "rest128th";
}
function accidentalGlyphName(alter) {
  if (alter === 1)
    return "accidentalSharp";
  if (alter === -1)
    return "accidentalFlat";
  if (alter === 0)
    return "accidentalNatural";
  if (alter === 2)
    return "accidentalDoubleSharp";
  if (alter === -2)
    return "accidentalDoubleFlat";
  return void 0;
}
function clefGlyphName(sign, stringCount) {
  if (sign === "G")
    return "gClef";
  if (sign === "F")
    return "fClef";
  if (sign === "C")
    return "cClef";
  if (sign === "percussion")
    return "unpitchedPercussionClef1";
  if (sign === "TAB")
    return stringCount === 4 ? "4stringTabClef" : "6stringTabClef";
  return void 0;
}
var ARTICULATION_GLYPHS = {
  staccato: "articStaccato",
  staccatissimo: "articStaccatissimo",
  accent: "articAccent",
  "strong-accent": "articMarcato",
  marcato: "articMarcato",
  tenuto: "articTenuto"
};
function articulationGlyphName(value, placement) {
  const stem = ARTICULATION_GLYPHS[value];
  if (stem === void 0)
    return void 0;
  return `${stem}${placement === "below" ? "Below" : "Above"}`;
}
var FLAG_COUNTS = { 1: "8th", 2: "16th", 3: "32nd", 4: "64th", 5: "128th" };
function flagGlyphName(count, direction) {
  const name = FLAG_COUNTS[Math.min(5, Math.max(1, count))];
  return `flag${name}${direction === "down" ? "Down" : "Up"}`;
}
function timeSignatureDigitGlyphName(digit) {
  if (!Number.isInteger(digit) || digit < 0 || digit > 9)
    throw new Error(`Not a time-signature digit: ${digit}`);
  return `timeSig${digit}`;
}
function formatNumber(value) {
  return Number(value.toFixed(6)).toString();
}

// dist/geometry/primitives.js
var NOTEHEAD_WIDTH = smuflGlyphMetrics("noteheadBlack").width;
var NOTEHEAD_HEIGHT = smuflGlyphMetrics("noteheadBlack").height;
var STEM_WIDTH = SMUFL_ENGRAVING_DEFAULTS.stemThickness;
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
    whole: event.duration.numerator / event.duration.denominator >= 1,
    staffSpace: context.staffSpace,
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
    whole: false,
    staffSpace: context.staffSpace,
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
    whole: event.duration.numerator / event.duration.denominator >= 1,
    staffSpace: context.staffSpace,
    unpitched: true,
    ...event.instrumentId === void 0 ? {} : { instrumentId: event.instrumentId },
    ...mapping === void 0 ? {} : { noteheadShape: mapping.notehead, stemDirection: mapping.stemDirection },
    bounds: { x: x - width / 2, y: y - height / 2, width, height }
  };
}
function stemForNotehead(head, direction, staffSpace) {
  const glyph = noteheadGlyphName(head.noteheadShape ?? "normal", true, false);
  const anchor = smuflAnchor(glyph, direction === "up" ? "stemUpSE" : "stemDownNW");
  const scale = NOTEHEAD_WIDTH > 0 ? head.bounds.width / (NOTEHEAD_WIDTH * staffSpace) : 1;
  const x = anchor === void 0 ? direction === "up" ? head.bounds.x + head.bounds.width - STEM_WIDTH : head.bounds.x : head.center.x - head.bounds.width / 2 + anchor[0] * scale * staffSpace;
  const startY = anchor === void 0 ? direction === "up" ? head.bounds.y : head.bounds.y + head.bounds.height : head.center.y - anchor[1] * scale * staffSpace;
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
  const thickness = staffSpace * SMUFL_ENGRAVING_DEFAULTS.beamThickness;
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
  const data = smuflGlyph(flagGlyphName(count, stem.direction));
  if (data === void 0)
    return void 0;
  const width = (data.bBoxNE[0] - data.bBoxSW[0]) / SMUFL_UNITS_PER_STAFF_SPACE * staffSpace;
  const height = (data.bBoxNE[1] - data.bBoxSW[1]) / SMUFL_UNITS_PER_STAFF_SPACE * staffSpace;
  const top = data.bBoxNE[1] / SMUFL_UNITS_PER_STAFF_SPACE * staffSpace;
  const x = stem.end.x;
  const y = stem.end.y - top;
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
  const radius = context.staffSpace * smuflGlyphMetrics("augmentationDot").width / 2;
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
    staffSpace,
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
    staffSpace,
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

// dist/render/svg.js
var DEFAULT_OPTIONS2 = { padding: 8 };
var STAFF_LINE_THICKNESS = SMUFL_ENGRAVING_DEFAULTS.staffLineThickness;
var STEM_THICKNESS = SMUFL_ENGRAVING_DEFAULTS.stemThickness;
function renderScoreSvg(geometry, options = {}) {
  const resolved = { ...DEFAULT_OPTIONS2, ...options };
  const diagnostics = [];
  const viewBox = paddedBounds(boundsIncludingClefs(geometry, options.document), resolved.padding);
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
    `width="${formatNumber2(width)}"`,
    `height="${formatNumber2(height)}"`,
    `viewBox="${formatNumber2(viewBox.x)} ${formatNumber2(viewBox.y)} ${formatNumber2(viewBox.width)} ${formatNumber2(viewBox.height)}"`,
    `preserveAspectRatio="xMidYMid meet"`,
    `role="img"`,
    `aria-labelledby="score-title${options.description === void 0 ? "" : " score-description"}"`,
    `data-renderer="m-sharing-notation-svg"`,
    `data-glyph-font="${SMUFL_FONT_NAME}"`,
    `data-glyph-font-version="${BRAVURA_VERSION}"`
  ];
  return { svg: `<svg ${attributes.join(" ")}>${body.join("")}</svg>`, diagnostics };
}
function renderStaff(staff, semanticStaff, diagnostics, readingOrder) {
  const stringCount = semanticStaff?.tuning?.length;
  const children3 = staff.measures.map((measure, index) => renderMeasure(measure, semanticStaff?.measures.find((candidate) => candidate.id === measure.sourceId), diagnostics, `${readingOrder}.${index + 1}`, stringCount)).join("");
  return `<g id="${idFor("staff", staff.staffId)}" data-kind="staff" data-source-id="${escapeXml3(staff.staffId)}" data-reading-order="${readingOrder}" aria-label="Staff ${escapeXml3(staff.staffId)}">${children3}</g>`;
}
function renderMeasure(measure, semanticMeasure, diagnostics, readingOrder, stringCount) {
  const children3 = [];
  if (semanticMeasure !== void 0)
    children3.push(renderMeasureHeader(measure, semanticMeasure, diagnostics, stringCount));
  children3.push(`<g id="${idFor("staff-geometry", measure.staff.sourceId)}" data-kind="staff-lines" data-source-id="${escapeXml3(measure.staff.sourceId)}">`);
  for (const [index, y] of measure.staff.lineY.entries()) {
    children3.push(`<line id="${idFor("staff-line", `${measure.staff.sourceId}-${index + 1}`)}" data-primitive="staff-line" x1="${formatNumber2(measure.staff.bounds.x)}" y1="${formatNumber2(y)}" x2="${formatNumber2(measure.staff.bounds.x + measure.staff.bounds.width)}" y2="${formatNumber2(y)}" stroke="currentColor" stroke-width="${formatNumber2(STAFF_LINE_THICKNESS)}" vector-effect="non-scaling-stroke"/>`);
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
function renderMeasureHeader(measure, semanticMeasure, diagnostics, stringCount) {
  const firstLine = measure.staff.lineY[0];
  const secondLine = measure.staff.lineY[1];
  const staffSpace = firstLine !== void 0 && secondLine !== void 0 ? Math.abs(secondLine - firstLine) : 10;
  const centerY = (measure.staff.top + measure.staff.bottom) / 2;
  const startX = measure.staff.bounds.x + staffSpace * 1.5;
  const clefName = clefGlyphName(semanticMeasure.clef.sign, stringCount);
  const clefLine = semanticMeasure.clef.line ?? 2;
  const clefReferenceY = measure.staff.lineY[clefLine - 1] ?? centerY;
  const children3 = [];
  let nextX = startX;
  if (clefName === void 0) {
    diagnostics.push({ severity: "warning", code: "SVG_MISSING_GLYPH", message: `No SMuFL clef glyph for ${semanticMeasure.clef.sign} in ${semanticMeasure.id}` });
    children3.push(textGlyph(`${semanticMeasure.id}-clef`, "?", nextX, centerY, staffSpace * 2, `clef ${semanticMeasure.clef.sign}`));
    nextX += staffSpace * 1.2;
  } else {
    children3.push(clefGlyph(`${semanticMeasure.id}-clef`, clefName, nextX, centerY, staffSpace, semanticMeasure.clef.octaveChange, clefReferenceY, clefLine));
    nextX += staffSpace * 2.4;
  }
  const fifths = semanticMeasure.keySignature.fifths;
  if (Math.abs(fifths) > 7) {
    diagnostics.push({ severity: "warning", code: "SVG_KEY_SIGNATURE_LIMIT", message: `Key signature ${fifths} exceeds the supported seven-accidental glyph range` });
  }
  const keyGlyph = fifths < 0 ? "accidentalFlat" : "accidentalSharp";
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
  const placed = placeSmuflGlyphAtOrigin(glyph, x, referenceY, staffSpace);
  const bounds = placed.bounds;
  const octave = octaveChange === void 0 ? "" : ` data-octave-change="${octaveChange}"`;
  const label = octaveChange === void 0 ? `clef ${glyph}` : `clef ${glyph} octave ${octaveChange}`;
  const reference = ` data-clef-line="${clefLine}" data-reference-y="${formatNumber2(referenceY)}"`;
  return `<g id="${idFor(glyph, sourceId)}" data-kind="${escapeXml3(label)}" data-source-id="${escapeXml3(sourceId)}" data-glyph-id="${glyph}"${octave}${reference} aria-label="${escapeXml3(label)}" data-bounds="${rectString(bounds)}"><path d="${placed.d}" transform="${placed.transform}" fill="currentColor"/></g>`;
}
function accidentalGlyph(sourceId, glyph, x, centerY, staffSpace) {
  const bounds = { x, y: centerY - staffSpace * 0.55, width: staffSpace * 0.65, height: staffSpace * 1.1 };
  return glyphGroup(sourceId, glyph, bounds, glyphPath(glyph, bounds), `key signature ${glyph}`);
}
function timeGlyph(sourceId, beats, beatUnit, x, centerY, staffSpace) {
  const bounds = { x, y: centerY - staffSpace, width: staffSpace * 1.1, height: staffSpace * 2 };
  const digitWidth = staffSpace * 0.9;
  const digitHeight = staffSpace * 0.95;
  const row = (values, rowCenterY) => {
    const totalWidth = values.length * digitWidth;
    return values.map((digit, index) => {
      const name = timeSignatureDigitGlyphName(digit);
      const rect = { x: x + (bounds.width - totalWidth) / 2 + index * digitWidth, y: rowCenterY - digitHeight / 2, width: digitWidth, height: digitHeight };
      const placed = placeSmuflGlyph(name, rect);
      return `<path data-glyph-id="${name}" d="${placed.d}" transform="${placed.transform}" fill="currentColor"/>`;
    }).join("");
  };
  const digits = String(beats).split("").map(Number);
  const units = String(beatUnit).split("").map(Number);
  const body = `${row(digits, centerY - staffSpace * 0.5)}${row(units, centerY + staffSpace * 0.5)}`;
  return `<g id="${idFor("time-signature", sourceId)}" data-kind="time-signature" data-source-id="${escapeXml3(sourceId)}" aria-label="Time signature ${beats}/${beatUnit}" data-bounds="${rectString(bounds)}">${body}</g>`;
}
function glyphGroup(sourceId, glyph, bounds, body, label) {
  return `<g id="${idFor(glyph, sourceId)}" data-kind="${escapeXml3(label)}" data-source-id="${escapeXml3(sourceId)}" data-glyph-id="${glyph}" aria-label="${escapeXml3(label)}" data-bounds="${rectString(bounds)}">${body}</g>`;
}
function glyphPath(glyph, rect) {
  const placed = placeSmuflGlyph(glyph, rect);
  return `<path d="${placed.d}" transform="${placed.transform}" fill="currentColor"/>`;
}
function textGlyph(sourceId, value, x, centerY, height, label) {
  const bounds = { x, y: centerY - height / 2, width: height, height };
  return `<text id="${idFor("text-fallback", sourceId)}" data-kind="${escapeXml3(label)}" data-source-id="${escapeXml3(sourceId)}" data-glyph-id="text-fallback" x="${formatNumber2(x + bounds.width / 2)}" y="${formatNumber2(centerY)}" text-anchor="middle" dominant-baseline="middle" font-family="M Sharing Text, sans-serif" font-size="${formatNumber2(height)}" fill="currentColor" aria-label="${escapeXml3(label)}">${escapeXml3(value)}</text>`;
}
function findStaff2(document, staffId) {
  return document?.parts.flatMap((part) => part.staves).find((staff) => staff.id === staffId);
}
function boundsIncludingClefs(geometry, document) {
  let top = geometry.bounds.y;
  let bottom = geometry.bounds.y + geometry.bounds.height;
  for (const staffLayout of geometry.staves) {
    const semanticStaff = findStaff2(document, staffLayout.staffId);
    if (semanticStaff === void 0)
      continue;
    for (const measure of staffLayout.measures) {
      const semanticMeasure = semanticStaff.measures.find((candidate) => candidate.id === measure.sourceId);
      if (semanticMeasure === void 0)
        continue;
      const clefName = clefGlyphName(semanticMeasure.clef.sign, semanticStaff.tuning?.length);
      if (clefName === void 0)
        continue;
      const firstLine = measure.staff.lineY[0];
      const secondLine = measure.staff.lineY[1];
      const staffSpace = firstLine !== void 0 && secondLine !== void 0 ? Math.abs(secondLine - firstLine) : 10;
      const line = semanticMeasure.clef.line ?? 2;
      const referenceY = measure.staff.lineY[line - 1] ?? (measure.staff.top + measure.staff.bottom) / 2;
      const placed = placeSmuflGlyphAtOrigin(clefName, 0, referenceY, staffSpace);
      top = Math.min(top, placed.bounds.y);
      bottom = Math.max(bottom, placed.bounds.y + placed.bounds.height);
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
  const shape = item.noteheadShape ?? "normal";
  const glyph = noteheadGlyphName(shape, item.filled, item.whole);
  const staffSpace = item.staffSpace;
  const ledgerLines = renderLedgerLines(item, staffSpace);
  const label = `${item.grace ? "grace note" : item.unpitched ? "unpitched note" : "note"} ${item.pitch.step}${item.pitch.octave}`;
  const note = element(item, glyph, glyphPath(glyph, item.bounds), label, item.eventId, `${item.sourceId}-pitch-${item.pitchIndex}`, item.instrumentId);
  const slash = item.graceSlash ? primitiveElement(`${item.sourceId}-slash`, "grace-slash", item.bounds, `<path d="M ${formatNumber2(item.bounds.x)} ${formatNumber2(item.bounds.y + item.bounds.height)} L ${formatNumber2(item.bounds.x + item.bounds.width)} ${formatNumber2(item.bounds.y)}" stroke="currentColor" stroke-width="${formatNumber2(Math.max(0.08, item.bounds.height * 0.12))}"/>`, "grace slash") : "";
  return `${ledgerLines}${note}${slash}`;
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
  const width = staffSpace * (NOTEHEAD_WIDTH + 2 * SMUFL_ENGRAVING_DEFAULTS.legerLineExtension);
  const thickness = staffSpace * SMUFL_ENGRAVING_DEFAULTS.legerLineThickness;
  return positions.map((position) => {
    const y = item.center.y + (item.staffPosition - position) * staffSpace / 2;
    const bounds = { x: item.center.x - width / 2, y: y - thickness / 2, width, height: thickness };
    return primitiveElement(`${item.sourceId}-ledger-${position}`, "ledger-line", bounds, `<line x1="${formatNumber2(bounds.x)}" y1="${formatNumber2(y)}" x2="${formatNumber2(bounds.x + bounds.width)}" y2="${formatNumber2(y)}" stroke="currentColor" stroke-width="${formatNumber2(bounds.height)}"/>`, `ledger line ${position}`);
  }).join("");
}
function renderStem(item) {
  return primitiveElement(`${item.sourceId}-stem-${item.pitchIndex}`, "stem", item.bounds, `<line x1="${formatNumber2(item.start.x)}" y1="${formatNumber2(item.start.y)}" x2="${formatNumber2(item.end.x)}" y2="${formatNumber2(item.end.y)}" stroke="currentColor" stroke-width="${formatNumber2(STEM_THICKNESS)}"/>`, `stem ${item.direction}`, item.eventId);
}
function renderRest(item) {
  const value = item.duration.numerator / item.duration.denominator;
  const glyph = restGlyphName(value);
  return element(item, glyph, glyphPath(glyph, item.bounds), "rest", item.eventId);
}
function renderAccidental(item, diagnostics) {
  const glyph = accidentalGlyphName(item.alter);
  if (glyph === void 0) {
    diagnostics.push({ severity: "warning", code: "SVG_MISSING_GLYPH", message: `No SMuFL accidental glyph for alter ${item.alter} on ${item.eventId}` });
    return textElement(item, "?", `accidental alter ${item.alter}`);
  }
  return element(item, glyph, glyphPath(glyph, item.bounds), `accidental ${item.alter}`, item.eventId, `${item.sourceId}-accidental-${item.pitchIndex}`);
}
function renderDot(item) {
  return element(item, "augmentationDot", glyphPath("augmentationDot", item.bounds), "augmentation dot", item.eventId);
}
function renderFlag(item) {
  const glyph = flagGlyphName(item.count, item.direction);
  return element(item, glyph, glyphPath(glyph, item.bounds), `${item.count}-flag ${item.direction}`, item.eventId);
}
function renderBeam(item) {
  return primitiveElement(item.sourceId, "beam", item.bounds, `<polygon points="${item.polygon.map(pointString).join(" ")}" fill="currentColor"/>`, `beam ${item.direction}`);
}
function renderTie(item) {
  const midX = (item.start.x + item.end.x) / 2;
  const lift = Math.max(0.4, item.bounds.height * 1.8);
  const path = `M ${pointString(item.start)} C ${formatNumber2(midX)} ${formatNumber2(item.start.y + lift)} ${formatNumber2(midX)} ${formatNumber2(item.end.y + lift)} ${pointString(item.end)}`;
  const thickness = item.staffSpace * SMUFL_ENGRAVING_DEFAULTS.tieEndpointThickness;
  return primitiveElement(`${item.fromEventId} ${item.toEventId}`, "tie", item.bounds, `<path d="${path}" fill="none" stroke="currentColor" stroke-width="${formatNumber2(thickness)}"/>`, `tie ${item.fromEventId} to ${item.toEventId}`);
}
function renderSlur(item) {
  const path = `M ${pointString(item.start)} Q ${pointString(item.control)} ${pointString(item.end)}`;
  const thickness = item.staffSpace * SMUFL_ENGRAVING_DEFAULTS.slurEndpointThickness;
  return primitiveElement(`${item.fromEventId} ${item.toEventId}`, "slur", item.bounds, `<path d="${path}" fill="none" stroke="currentColor" stroke-width="${formatNumber2(thickness)}"/>`, `slur ${item.fromEventId} to ${item.toEventId}`);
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
    const glyph = articulationGlyphName(item.value, item.placement);
    if (glyph !== void 0)
      return renderArticulation(item, glyph, placement);
  }
  const ariaLabel = item.kind === "lyric-hyphen" ? "lyric syllable separator" : item.value;
  return `<text id="${idFor(item.kind, item.sourceId)}" data-kind="${item.kind}" data-source-id="${escapeXml3(item.sourceId)}"${event}${verse}${placement} data-glyph-id="text-fallback" x="${formatNumber2(item.anchor.x)}" y="${formatNumber2(item.anchor.y)}" text-anchor="middle" dominant-baseline="middle" font-family="M Sharing Text, sans-serif" font-size="${formatNumber2(Math.max(6, item.bounds.height * 0.9))}" fill="currentColor" aria-label="${escapeXml3(ariaLabel)}">${escapeXml3(item.value)}</text>`;
}
function renderSnapPizzicato(item, event, placement) {
  const glyph = item.placement === "below" ? "pluckedSnapPizzicatoBelow" : "pluckedSnapPizzicatoAbove";
  return `<g id="${idFor("technique", item.sourceId)}" data-kind="technique" data-source-id="${escapeXml3(item.sourceId)}"${event}${placement} data-glyph-id="${glyph}" aria-label="snap-pizzicato" data-bounds="${rectString(item.bounds)}">${glyphPath(glyph, item.bounds)}</g>`;
}
function renderOpenString(item, event, placement) {
  const radius = Math.min(item.bounds.width, item.bounds.height) * 0.32;
  const strokeWidth = Math.max(0.8, radius * 0.28);
  const circle = `<circle cx="${formatNumber2(item.anchor.x)}" cy="${formatNumber2(item.anchor.y)}" r="${formatNumber2(radius)}" fill="none" stroke="currentColor" stroke-width="${formatNumber2(strokeWidth)}"/>`;
  return `<g id="${idFor("technique", item.sourceId)}" data-kind="technique" data-source-id="${escapeXml3(item.sourceId)}"${event}${placement} data-primitive="open-string" aria-label="open-string" data-bounds="${rectString(item.bounds)}">${circle}</g>`;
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
  const body = `<path d="M ${formatNumber2(x)} ${formatNumber2(upperStart)} L ${formatNumber2(x + width)} ${formatNumber2(upperEnd)} M ${formatNumber2(x)} ${formatNumber2(lowerStart)} L ${formatNumber2(x + width)} ${formatNumber2(lowerEnd)}" fill="none" stroke="currentColor" stroke-width="${formatNumber2(strokeWidth)}" stroke-linecap="round"/>`;
  return `<g id="${idFor("hairpin", item.sourceId)}" data-kind="hairpin" data-source-id="${escapeXml3(item.sourceId)}"${placement} data-type="${escapeXml3(item.value)}" aria-label="${escapeXml3(item.value)} hairpin" data-bounds="${rectString(item.bounds)}">${body}</g>`;
}
function renderArticulation(item, glyph, placement) {
  return `<g id="${idFor(glyph, item.sourceId)}" data-kind="articulation" data-source-id="${escapeXml3(item.sourceId)}"${item.eventId === void 0 ? "" : ` data-event-id="${escapeXml3(item.eventId)}"`}${placement} data-glyph-id="${glyph}" aria-label="${escapeXml3(item.value)}" data-bounds="${rectString(item.bounds)}">${glyphPath(glyph, item.bounds)}</g>`;
}
function navigationGlyph(item, glyph, event) {
  return `<g id="${idFor(glyph, item.sourceId)}" data-kind="navigation" data-source-id="${escapeXml3(item.sourceId)}"${event} data-glyph-id="${glyph}" aria-label="${glyph}" data-bounds="${rectString(item.bounds)}">${glyphPath(glyph, item.bounds)}</g>`;
}
function element(item, glyph, body, label, eventId, identity = item.sourceId, instrumentId) {
  const event = eventId === void 0 ? "" : ` data-event-id="${escapeXml3(eventId)}"`;
  const instrument = instrumentId === void 0 ? "" : ` data-instrument-id="${escapeXml3(instrumentId)}"`;
  return `<g id="${idFor(glyph, identity)}" data-kind="${escapeXml3(label)}" data-source-id="${escapeXml3(item.sourceId)}"${event}${instrument} data-glyph-id="${glyph}" aria-label="${escapeXml3(label)}" data-bounds="${rectString(item.bounds)}">${body}</g>`;
}
function primitiveElement(sourceId, primitive, bounds, body, label, eventId) {
  const event = eventId === void 0 ? "" : ` data-event-id="${escapeXml3(eventId)}"`;
  return `<g id="${idFor(primitive, sourceId)}" data-kind="${escapeXml3(label)}" data-source-id="${escapeXml3(sourceId)}"${event} data-primitive="${primitive}" aria-label="${escapeXml3(label)}" data-bounds="${rectString(bounds)}">${body}</g>`;
}
function textElement(item, value, label) {
  return `<text id="${idFor("text-fallback", item.sourceId)}" data-kind="${escapeXml3(label)}" data-source-id="${escapeXml3(item.sourceId)}" data-glyph-id="text-fallback" x="${formatNumber2(item.bounds.x + item.bounds.width / 2)}" y="${formatNumber2(item.bounds.y + item.bounds.height / 2)}" text-anchor="middle" dominant-baseline="middle" font-family="M Sharing Text, sans-serif" font-size="${formatNumber2(Math.max(6, item.bounds.height))}" fill="currentColor" aria-label="${escapeXml3(label)}">${escapeXml3(value)}</text>`;
}
function paddedBounds(bounds, padding) {
  return { x: bounds.x - padding, y: bounds.y - padding, width: Math.max(1, bounds.width + padding * 2), height: Math.max(1, bounds.height + padding * 2) };
}
function idFor(kind, sourceId) {
  return `msharing-${kind}-${sourceId.replace(/[^A-Za-z0-9_.:-]+/g, "-")}`;
}
function pointString(point) {
  return `${formatNumber2(point.x)},${formatNumber2(point.y)}`;
}
function rectString(rect) {
  return `${formatNumber2(rect.x)},${formatNumber2(rect.y)},${formatNumber2(rect.width)},${formatNumber2(rect.height)}`;
}
function formatNumber2(value) {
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
  BRAVURA_VERSION,
  MUSICXML_CHORD_QUALITIES,
  NOTATION_ENGINE_VERSION,
  NOTEHEAD_HEIGHT,
  NOTEHEAD_WIDTH,
  SMUFL_ANCHORS,
  SMUFL_ENGRAVING_DEFAULTS,
  SMUFL_FONT_NAME,
  SMUFL_GLYPH_DATA,
  SMUFL_UNITS_PER_EM,
  SMUFL_UNITS_PER_STAFF_SPACE,
  STEM_WIDTH,
  accidentalGeometry,
  accidentalGlyphName,
  addTimingPositions,
  applyCommand,
  applyHistoryCommand,
  applyHistoryTransaction,
  applyTransaction,
  articulationGlyphName,
  articulationMark,
  beamForHeads,
  buildPlaybackPlan,
  chordSymbolLabel,
  clefGlyphName,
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
  flagGlyphName,
  greatestCommonDivisor,
  hasSmuflGlyph,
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
  noteheadGlyphName,
  parseCommand,
  parseMuseScore,
  parseMusicXml,
  parseSafeXml,
  parseScore,
  pitchY,
  placeSmuflGlyph,
  placeSmuflGlyphAtOrigin,
  redo,
  renderScoreLayoutSvg,
  renderScoreSvg,
  renderTablatureSvg,
  resolveChordQuality,
  restGeometry,
  restGlyphName,
  serializeCommand,
  serializeScore,
  slurBetween,
  smuflAnchor,
  smuflAnchors,
  smuflGlyph,
  smuflGlyphMetrics,
  smuflGlyphNames,
  staffGeometry,
  staffLineY,
  staffPositionForPitch,
  stemForNotehead,
  subtractTimingPositions,
  summarizeDiagnostics,
  textMark,
  tieBetween,
  timeSignatureDigitGlyphName,
  timingPosition,
  timingPositionValue,
  transposeScore,
  transposeScoreByInstrumentInterval,
  transposeScoreByInstrumentMetadata,
  traverseScore,
  undo,
  validateScore
};
