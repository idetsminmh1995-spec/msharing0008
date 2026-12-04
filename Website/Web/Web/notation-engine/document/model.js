import { addTimingPositions, compareTimingPositions, duration, durationValue, effectiveTimingDuration, timingPosition, timingPositionValue, } from "../music/primitives.js";
const instrumentFamilies = new Set(["keyboard", "percussion", "plucked", "strings", "woodwind", "brass", "voice", "other"]);
export function createScore(options = {}) {
    const meter = options.meter ?? { beats: 4, beatUnit: 4 };
    const clef = options.clef ?? { sign: "G", line: 2 };
    const keySignature = options.keySignature ?? { fifths: 0, mode: "major" };
    const measure = {
        id: "measure-1",
        number: 1,
        meter,
        clef,
        keySignature,
        voices: [{ id: "voice-1", events: [] }],
    };
    const staff = {
        id: "staff-1",
        name: options.partName ?? "Staff 1",
        measures: [measure],
    };
    const part = {
        id: "part-1",
        name: options.partName ?? "Part 1",
        staves: [staff],
    };
    return {
        schemaVersion: 1,
        id: options.id ?? "score-1",
        title: options.title ?? "Untitled score",
        parts: [part],
    };
}
export function validateScore(document) {
    const diagnostics = [];
    const ids = new Set();
    if (document.schemaVersion !== 1) {
        diagnostics.push({
            severity: "error",
            code: "UNSUPPORTED_SCHEMA_VERSION",
            message: `Unsupported score schema version: ${String(document.schemaVersion)}`,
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
        const instrumentDeclarationIds = new Set();
        for (const declaration of part.instrumentDeclarations ?? []) {
            if (declaration.id.trim().length === 0)
                diagnostics.push({ severity: "error", code: "EMPTY_SCORE_INSTRUMENT_ID", message: `Part ${part.id} has an empty score-instrument id` });
            else if (instrumentDeclarationIds.has(declaration.id))
                diagnostics.push({ severity: "error", code: "DUPLICATE_SCORE_INSTRUMENT_ID", message: `Part ${part.id} repeats score-instrument id ${declaration.id}` });
            instrumentDeclarationIds.add(declaration.id);
            if (declaration.name.trim().length === 0)
                diagnostics.push({ severity: "error", code: "EMPTY_SCORE_INSTRUMENT_NAME", message: `Score-instrument ${declaration.id} name must not be empty` });
        }
        if (part.instrument !== undefined) {
            if (part.instrument.name.trim().length === 0)
                diagnostics.push({ severity: "error", code: "EMPTY_INSTRUMENT_NAME", message: `Part ${part.id} instrument name must not be empty` });
            if (!instrumentFamilies.has(part.instrument.family)) {
                diagnostics.push({ severity: "error", code: "UNSUPPORTED_INSTRUMENT_FAMILY", message: `Part ${part.id} instrument family is unsupported` });
            }
            if (part.instrument.transposition !== undefined && (!Number.isInteger(part.instrument.transposition.chromaticSemitones) || !Number.isInteger(part.instrument.transposition.diatonicSteps) || (part.instrument.transposition.octaveChange !== undefined && !Number.isInteger(part.instrument.transposition.octaveChange)))) {
                diagnostics.push({ severity: "error", code: "INVALID_INSTRUMENT_TRANSPOSITION", message: `Part ${part.id} instrument transposition must use integer chromatic, diatonic, and octave intervals` });
            }
        }
        if (part.staves.length === 0) {
            diagnostics.push({
                severity: "error",
                code: "PART_WITHOUT_STAFF",
                message: `Part ${part.id} must contain at least one staff`,
            });
        }
        for (const [staffIndex, staff] of part.staves.entries()) {
            checkUniqueId(staff.id, "staff", ids, diagnostics);
            if (staff.measures.length === 0) {
                diagnostics.push({
                    severity: "error",
                    code: "STAFF_WITHOUT_MEASURE",
                    message: `Staff ${staff.id} must contain at least one measure`,
                });
            }
            const openEndings = new Set();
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
                    if (symbol.bass !== undefined && (!"ABCDEFG".includes(symbol.bass.step) || !Number.isFinite(symbol.bass.alter)))
                        diagnostics.push({ severity: "error", code: "INVALID_CHORD_SYMBOL_BASS", message: `Chord symbol ${symbol.id} has an invalid bass note` });
                    for (const alteration of symbol.alterations ?? [])
                        if (!Number.isInteger(alteration.degree) || alteration.degree < 1 || alteration.degree > 13 || !Number.isFinite(alteration.alter))
                            diagnostics.push({ severity: "error", code: "INVALID_CHORD_SYMBOL_ALTERATION", message: `Chord symbol ${symbol.id} has an invalid degree alteration` });
                }
                for (const direction of measure.directions ?? []) {
                    checkUniqueId(direction.id, "direction", ids, diagnostics);
                    if (direction.kind !== "tempo" && direction.kind !== "dynamic" && direction.kind !== "text" && direction.kind !== "navigation") {
                        diagnostics.push({ severity: "error", code: "UNSUPPORTED_DIRECTION_KIND", message: `Direction ${direction.id} kind is unsupported` });
                    }
                    if (direction.kind === "navigation" && direction.value !== "segno" && direction.value !== "coda")
                        diagnostics.push({ severity: "error", code: "INVALID_NAVIGATION_MARK", message: `Navigation mark ${direction.id} must be segno or coda` });
                    if (direction.placement !== undefined && direction.placement !== "above" && direction.placement !== "below") {
                        diagnostics.push({ severity: "error", code: "INVALID_DIRECTION_PLACEMENT", message: `Direction ${direction.id} placement is unsupported` });
                    }
                    if (direction.value.trim().length === 0) {
                        diagnostics.push({ severity: "warning", code: "EMPTY_DIRECTION", message: `Direction ${direction.id} is empty` });
                    }
                }
                validatePositiveInteger(measure.number, `measure ${measure.id} number`, diagnostics);
                validateMeter(measure.meter, measure.id, diagnostics);
                validateClef(measure.clef, measure.id, diagnostics);
                validateKeySignature(measure.keySignature, measure.id, diagnostics);
                for (const barline of measure.barlines ?? []) {
                    if (barline.location !== "left" && barline.location !== "middle" && barline.location !== "right") {
                        diagnostics.push({ severity: "error", code: "INVALID_BARLINE_LOCATION", message: `Measure ${measure.id} has an unsupported barline location` });
                    }
                    if (barline.repeat !== undefined) {
                        if (barline.repeat.direction !== "forward" && barline.repeat.direction !== "backward")
                            diagnostics.push({ severity: "error", code: "INVALID_REPEAT_DIRECTION", message: `Measure ${measure.id} repeat direction is unsupported` });
                        if (barline.repeat.times !== undefined && (!Number.isInteger(barline.repeat.times) || barline.repeat.times < 2))
                            diagnostics.push({ severity: "error", code: "INVALID_REPEAT_TIMES", message: `Measure ${measure.id} repeat times must be an integer of at least 2` });
                    }
                    if (barline.ending !== undefined) {
                        if (barline.ending.number.trim().length === 0 || !["start", "stop", "discontinue"].includes(barline.ending.type)) {
                            diagnostics.push({ severity: "error", code: "INVALID_ENDING_MARK", message: `Measure ${measure.id} has an invalid ending mark` });
                        }
                        else if (staffIndex === 0) {
                            const key = barline.ending.number.trim();
                            if (barline.ending.type === "start") {
                                if (openEndings.has(key))
                                    diagnostics.push({ severity: "error", code: "DUPLICATE_ENDING_START", message: `Ending ${key} starts again before it closes in part ${part.id}` });
                                openEndings.add(key);
                            }
                            else if (!openEndings.delete(key)) {
                                diagnostics.push({ severity: "error", code: "ENDING_WITHOUT_START", message: `Ending ${key} closes without a matching start in part ${part.id}` });
                            }
                        }
                    }
                }
                if (measure.tempo !== undefined) {
                    validateTempo(measure.tempo, measure.id, diagnostics);
                }
                if (measure.voices.length === 0) {
                    diagnostics.push({
                        severity: "error",
                        code: "MEASURE_WITHOUT_VOICE",
                        message: `Measure ${measure.id} must contain at least one voice`,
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
                        if (event.onset !== undefined && (!Number.isFinite(event.onset) || event.onset < 0)) {
                            diagnostics.push({ severity: "error", code: "INVALID_EVENT_ONSET", message: `Event ${event.id} onset must be finite and non-negative` });
                        }
                        validateDuration(event.duration, event.id, diagnostics);
                        if (event.duration === undefined || event.duration === null || typeof event.duration !== "object") {
                            continue;
                        }
                        if (event.tuplet !== undefined) {
                            validateTuplet(event.tuplet, event.id, diagnostics);
                        }
                        const eventDuration = durationValue(event.duration);
                        totalDuration += eventDuration;
                        if (event.onsetPosition !== undefined && !isValidTimingPosition(event.onsetPosition)) {
                            diagnostics.push({
                                severity: "error",
                                code: "INVALID_EVENT_ONSET_POSITION",
                                message: `Event ${event.id} onset position must be a non-negative rational value`,
                            });
                        }
                        if (event.onsetPosition !== undefined && isValidTimingPosition(event.onsetPosition)) {
                            if (previousOnsetPosition !== undefined && compareTimingPositions(event.onsetPosition, previousOnsetPosition) < 0) {
                                diagnostics.push({
                                    severity: "warning",
                                    code: "EVENT_TIMELINE_OUT_OF_ORDER",
                                    message: `Event ${event.id} onset precedes the previous event in voice ${voice.id}`,
                                });
                            }
                            previousOnsetPosition = event.onsetPosition;
                            if (isValidDurationShape(event.duration) && isValidTupletShape(event.tuplet)) {
                                const eventEnd = addTimingPositions(event.onsetPosition, effectiveTimingDuration(event.duration, event.tuplet));
                                if (latestEndPosition === undefined || compareTimingPositions(eventEnd, latestEndPosition) > 0)
                                    latestEndPosition = eventEnd;
                            }
                        }
                        if (event.onsetPosition === undefined && event.onset !== undefined && Number.isFinite(event.onset)) {
                            hasOnset = true;
                            if (previousOnset !== undefined && event.onset < previousOnset) {
                                diagnostics.push({
                                    severity: "warning",
                                    code: "EVENT_TIMELINE_OUT_OF_ORDER",
                                    message: `Event ${event.id} onset precedes the previous event in voice ${voice.id}`,
                                });
                            }
                            previousOnset = event.onset;
                            if (Number.isFinite(eventDuration))
                                latestEnd = Math.max(latestEnd, event.onset + eventDuration);
                        }
                        if (event.kind === "note" || event.kind === "chord") {
                            if (event.crossStaffFrom !== undefined && (!Number.isInteger(event.crossStaffFrom) || event.crossStaffFrom <= 0))
                                diagnostics.push({ severity: "error", code: "INVALID_CROSS_STAFF_SOURCE", message: `Event ${event.id} cross-staff source must be a positive staff number` });
                            for (const beam of event.beamMarkers ?? []) {
                                if (!Number.isInteger(beam.number) || beam.number <= 0 || !["begin", "continue", "end", "forward hook", "backward hook"].includes(beam.value))
                                    diagnostics.push({ severity: "error", code: "INVALID_BEAM_MARKER", message: `Event ${event.id} has an invalid beam marker` });
                            }
                            for (const [graceIndex, grace] of (event.graceNotes ?? []).entries()) {
                                validatePitch(grace.pitch, `${event.id}-grace-${graceIndex + 1}`, diagnostics);
                                if (grace.slash !== undefined && typeof grace.slash !== "boolean")
                                    diagnostics.push({ severity: "error", code: "INVALID_GRACE_NOTE_SLASH", message: `Event ${event.id} grace note slash flag must be boolean` });
                                for (const field of ["stealTimePrevious", "stealTimeFollowing"]) {
                                    const percentage = grace[field];
                                    if (percentage !== undefined && (!Number.isFinite(percentage) || percentage < 0 || percentage > 100))
                                        diagnostics.push({ severity: "error", code: "INVALID_GRACE_STEAL_PERCENTAGE", message: `Event ${event.id} grace note ${field} must be a finite percentage from 0 to 100` });
                                }
                                if (grace.makeTime !== undefined)
                                    validateDuration(grace.makeTime, `${event.id}-grace-${graceIndex + 1}`, diagnostics);
                            }
                            for (const lyric of event.lyricSyllables ?? []) {
                                if (lyric.verse.trim().length === 0 || lyric.text.trim().length === 0)
                                    diagnostics.push({ severity: "error", code: "INVALID_LYRIC_TEXT", message: `Event ${event.id} lyric verse and text must not be empty` });
                                if (lyric.syllabic !== undefined && !["single", "begin", "middle", "end"].includes(lyric.syllabic))
                                    diagnostics.push({ severity: "error", code: "INVALID_LYRIC_SYLLABIC", message: `Event ${event.id} lyric syllabic value is unsupported` });
                                if (lyric.extend !== undefined && !["start", "continue", "stop"].includes(lyric.extend))
                                    diagnostics.push({ severity: "error", code: "INVALID_LYRIC_EXTEND", message: `Event ${event.id} lyric extension value is unsupported` });
                            }
                        }
                        if (event.kind === "unpitched") {
                            if (!"ABCDEFG".includes(event.displayStep))
                                diagnostics.push({ severity: "error", code: "INVALID_UNPITCHED_DISPLAY_STEP", message: `Event ${event.id} display step must be A through G` });
                            if (!Number.isInteger(event.displayOctave))
                                diagnostics.push({ severity: "error", code: "INVALID_UNPITCHED_DISPLAY_OCTAVE", message: `Event ${event.id} display octave must be an integer` });
                            if (event.instrumentId !== undefined && event.instrumentId.trim().length === 0)
                                diagnostics.push({ severity: "error", code: "INVALID_PERCUSSION_INSTRUMENT_ID", message: `Event ${event.id} percussion instrument id must not be empty` });
                            else if (event.instrumentId !== undefined && !instrumentDeclarationIds.has(event.instrumentId))
                                diagnostics.push({ severity: "error", code: "UNDECLARED_PERCUSSION_INSTRUMENT_ID", message: `Event ${event.id} references undeclared score-instrument id ${event.instrumentId}` });
                        }
                        else if (event.kind === "note") {
                            validatePitch(event.pitch, event.id, diagnostics);
                        }
                        else if (event.kind === "chord") {
                            if (event.pitches.length === 0) {
                                diagnostics.push({
                                    severity: "error",
                                    code: "EMPTY_CHORD",
                                    message: `Chord ${event.id} must contain at least one pitch`,
                                });
                            }
                            for (const pitch of event.pitches) {
                                validatePitch(pitch, event.id, diagnostics);
                            }
                            if (event.pitchTies !== undefined && (event.pitchTies.length !== event.pitches.length || event.pitchTies.some((ties) => (ties.tieStart !== undefined && typeof ties.tieStart !== "boolean") || (ties.tieStop !== undefined && typeof ties.tieStop !== "boolean")))) {
                                diagnostics.push({ severity: "error", code: "INVALID_CHORD_TIES", message: `Chord ${event.id} tie flags must align with its pitches` });
                            }
                        }
                    }
                    const expectedDuration = measure.meter.beats / measure.meter.beatUnit;
                    const occupiedDuration = hasOnset ? latestEnd : totalDuration;
                    const exactMeasureOverflow = latestEndPosition !== undefined
                        && compareTimingPositions(latestEndPosition, timingPosition(measure.meter.beats, measure.meter.beatUnit)) > 0;
                    if (exactMeasureOverflow || (latestEndPosition === undefined && Number.isFinite(occupiedDuration) && occupiedDuration > expectedDuration + Number.EPSILON)) {
                        const occupiedLabel = latestEndPosition === undefined ? occupiedDuration : timingPositionValue(latestEndPosition);
                        diagnostics.push({
                            severity: "error",
                            code: "MEASURE_OVERFULL",
                            message: `Voice ${voice.id} exceeds measure ${measure.id} duration at onset ${occupiedLabel}`,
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
export function serializeScore(document) {
    return JSON.stringify(document);
}
export function parseScore(source) {
    let parsed;
    try {
        parsed = JSON.parse(source);
    }
    catch (error) {
        return {
            document: null,
            diagnostics: [{
                    severity: "error",
                    code: "MALFORMED_SCORE_JSON",
                    message: error instanceof Error ? error.message : "Score JSON is malformed",
                }],
        };
    }
    if (!isScoreRootShape(parsed)) {
        return {
            document: null,
            diagnostics: [{
                    severity: "error",
                    code: "INVALID_SCORE_DOCUMENT",
                    message: "Serialized score must contain a schemaVersion, id, title, and parts array",
                }],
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
            message: `Duplicate ${kind} id: ${id}`,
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
    if (clef.line !== undefined) {
        validatePositiveInteger(clef.line, `measure ${measureId} clef line`, diagnostics);
    }
    if (clef.octaveChange !== undefined && !Number.isInteger(clef.octaveChange)) {
        diagnostics.push({
            severity: "error",
            code: "INVALID_CLEF_OCTAVE_CHANGE",
            message: `Measure ${measureId} clef octave change must be an integer`,
        });
    }
}
function validateKeySignature(keySignature, measureId, diagnostics) {
    if (!Number.isInteger(keySignature.fifths)) {
        diagnostics.push({
            severity: "error",
            code: "INVALID_KEY_SIGNATURE",
            message: `Measure ${measureId} key signature fifths must be an integer`,
        });
    }
    if (keySignature.mode !== "major" && keySignature.mode !== "minor") {
        diagnostics.push({
            severity: "error",
            code: "INVALID_KEY_SIGNATURE",
            message: `Measure ${measureId} key signature mode is unsupported`,
        });
    }
}
function validateTempo(tempo, measureId, diagnostics) {
    if (!Number.isFinite(tempo.beatsPerMinute) || tempo.beatsPerMinute <= 0) {
        diagnostics.push({
            severity: "error",
            code: "INVALID_TEMPO",
            message: `Measure ${measureId} tempo must be finite and positive`,
        });
    }
    validatePositiveInteger(tempo.beatUnit, `measure ${measureId} tempo beat unit`, diagnostics);
}
function validateTuplet(tuplet, eventId, diagnostics) {
    if (!Number.isInteger(tuplet.actual) || tuplet.actual <= 0 || !Number.isInteger(tuplet.normal) || tuplet.normal <= 0) {
        diagnostics.push({
            severity: "error",
            code: "INVALID_TUPLET_RATIO",
            message: `Event ${eventId} tuplet ratio must contain positive integers`,
        });
    }
}
function validatePitch(pitch, eventId, diagnostics) {
    if (!"ABCDEFG".includes(pitch.step)) {
        diagnostics.push({
            severity: "error",
            code: "INVALID_PITCH_STEP",
            message: `Event ${eventId} pitch step is unsupported`,
        });
    }
    if (!Number.isFinite(pitch.alter)) {
        diagnostics.push({
            severity: "error",
            code: "INVALID_PITCH_ALTER",
            message: `Event ${eventId} pitch alter must be finite`,
        });
    }
    if (!Number.isInteger(pitch.octave)) {
        diagnostics.push({
            severity: "error",
            code: "INVALID_PITCH_OCTAVE",
            message: `Event ${eventId} pitch octave must be an integer`,
        });
    }
}
function isValidTimingPosition(value) {
    return Number.isInteger(value.numerator)
        && value.numerator >= 0
        && Number.isInteger(value.denominator)
        && value.denominator > 0;
}
function isValidDurationShape(value) {
    return Number.isInteger(value.numerator) && value.numerator > 0 && Number.isInteger(value.denominator) && value.denominator > 0;
}
function isValidTupletShape(value) {
    return value === undefined
        || (Number.isInteger(value.actual) && value.actual > 0 && Number.isInteger(value.normal) && value.normal > 0);
}
function validateDuration(value, eventId, diagnostics) {
    if (value === undefined || value === null || typeof value !== "object") {
        diagnostics.push({ severity: "error", code: "INVALID_DURATION", message: `Event ${eventId} has invalid duration` });
        return;
    }
    try {
        const normalized = duration(value.numerator, value.denominator);
        if (normalized.numerator !== value.numerator || normalized.denominator !== value.denominator) {
            diagnostics.push({
                severity: "warning",
                code: "NON_NORMALIZED_DURATION",
                message: `Event ${eventId} duration is not normalized`,
            });
        }
    }
    catch (error) {
        diagnostics.push({
            severity: "error",
            code: "INVALID_DURATION",
            message: error instanceof Error ? error.message : `Event ${eventId} has invalid duration`,
        });
    }
}
function isScoreRootShape(value) {
    if (value === null || typeof value !== "object")
        return false;
    const candidate = value;
    return "schemaVersion" in candidate
        && typeof candidate.id === "string"
        && typeof candidate.title === "string"
        && Array.isArray(candidate.parts);
}
