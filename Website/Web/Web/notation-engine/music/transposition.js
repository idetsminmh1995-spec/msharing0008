const steps = ["C", "D", "E", "F", "G", "A", "B"];
const naturalSemitones = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** Transpose a score by an explicit chromatic/diatonic interval, immutably and atomically. */
export function transposeScore(document, interval, options = {}) {
    const diagnostics = [];
    if (!Number.isInteger(interval.chromaticSemitones) || !Number.isInteger(interval.diatonicSteps) || (interval.octaveChange !== undefined && !Number.isInteger(interval.octaveChange))) {
        return { document, diagnostics: [diagnostic("error", "INVALID_TRANSPOSITION_INTERVAL", "Chromatic semitones, diatonic steps, and octave change must be integers")] };
    }
    const effectiveInterval = {
        chromaticSemitones: interval.chromaticSemitones + (interval.octaveChange ?? 0) * 12,
        diatonicSteps: interval.diatonicSteps + (interval.octaveChange ?? 0) * 7,
    };
    const accidentalLimit = options.accidentalLimit ?? 2;
    const octaveRange = options.octaveRange ?? { minimum: -1, maximum: 9 };
    if (!Number.isFinite(accidentalLimit) || accidentalLimit < 0 || !Number.isInteger(octaveRange.minimum) || !Number.isInteger(octaveRange.maximum) || octaveRange.minimum > octaveRange.maximum) {
        return { document, diagnostics: [diagnostic("error", "INVALID_TRANSPOSITION_BOUNDS", "Transposition accidental and octave bounds are invalid")] };
    }
    if (options.keySignaturePolicy !== undefined && options.keySignaturePolicy !== "preserve" && options.keySignaturePolicy !== "transpose") {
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
                    }
                    else {
                        keySignature = { ...measure.keySignature, fifths };
                    }
                }
                return {
                    ...measure,
                    keySignature,
                    voices: measure.voices.map((voice) => ({ ...voice, events: voice.events.map(transposeEvent) })),
                };
            }),
        })),
    }));
    if (diagnostics.some((item) => item.severity === "error"))
        return { document, diagnostics };
    const candidate = { ...document, parts };
    return { document: candidate, diagnostics };
}
/**
 * Apply an explicitly supplied written-to-concert (or concert-to-written) interval.
 * Instrument identity and interval selection remain the caller's responsibility.
 */
export function transposeScoreByInstrumentInterval(document, instrumentInterval, options = {}) {
    return transposeScore(document, instrumentInterval, options);
}
/** Transpose each part using its declared written-to-concert interval. */
export function transposeScoreByInstrumentMetadata(document, direction = "written-to-concert", options = {}) {
    if (direction !== "written-to-concert" && direction !== "concert-to-written") {
        return { document, diagnostics: [diagnostic("error", "INVALID_INSTRUMENT_TRANSPOSITION_DIRECTION", "Direction must be written-to-concert or concert-to-written")] };
    }
    const diagnostics = [];
    const parts = document.parts.map((part) => {
        const interval = part.instrument?.transposition;
        if (interval === undefined) {
            diagnostics.push(diagnostic("error", "MISSING_INSTRUMENT_TRANSPOSITION", `Part ${part.id} has no declared instrument transposition interval`));
            return part;
        }
        const selected = direction === "written-to-concert"
            ? interval
            : { chromaticSemitones: -interval.chromaticSemitones, diatonicSteps: -interval.diatonicSteps, ...(interval.octaveChange === undefined ? {} : { octaveChange: -interval.octaveChange }) };
        const result = transposeScore({ ...document, parts: [part] }, selected, options);
        diagnostics.push(...result.diagnostics);
        return result.document.parts[0] ?? part;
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
    const targetIndex = ((diatonicAbsolute % 7) + 7) % 7;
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
