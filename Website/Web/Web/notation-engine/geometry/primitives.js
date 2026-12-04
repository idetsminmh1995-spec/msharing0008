export const NOTEHEAD_WIDTH = 1.25;
export const NOTEHEAD_HEIGHT = 0.85;
export const STEM_WIDTH = 0.12;
export const STAFF_LINE_COUNT = 5;
const STEP_INDEX = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
export function staffLineY(originY, line, staffSpace) {
    return originY + (STAFF_LINE_COUNT - line) * staffSpace;
}
export function staffPositionForPitch(pitch, clef) {
    const clefLine = clef.line ?? (clef.sign === "F" ? 4 : clef.sign === "C" ? 3 : 2);
    const clefStep = clef.sign === "F" ? 3 : clef.sign === "C" ? 0 : 4;
    // The F clef's reference pitch is F3; G and C clefs use G4 and C4.
    const clefOctave = clef.sign === "F" ? 3 : 4;
    const pitchIndex = pitch.octave * 7 + STEP_INDEX[pitch.step];
    const clefIndex = clefOctave * 7 + clefStep;
    return (pitchIndex - clefIndex) + (clefLine - 1) * 2;
}
export function pitchY(pitch, clef, originY, staffSpace) {
    // `originY` is the top staff line. Staff positions count diatonic steps
    // upward from the bottom line, so position 8 is the top line.
    return originY + (8 - staffPositionForPitch(pitch, clef)) * (staffSpace / 2);
}
export function eventX(onset, _duration, context, onsetPosition) {
    const position = onsetPosition === undefined ? (onset ?? 0) : onsetPosition.numerator / onsetPosition.denominator;
    const meter = context.meter ?? { beats: 4, beatUnit: 4 };
    const measureWholeNotes = meter.beats / meter.beatUnit;
    const normalized = Math.max(0, Math.min(1, position / measureWholeNotes));
    const minimum = context.originX + context.staffSpace * 2;
    const maximum = context.originX + context.width - context.staffSpace * 2;
    return minimum + normalized * (maximum - minimum);
}
export function staffGeometry(context, sourceId) {
    const lineY = Array.from({ length: STAFF_LINE_COUNT }, (_, index) => staffLineY(context.originY, index + 1, context.staffSpace));
    const top = Math.min(...lineY);
    const bottom = Math.max(...lineY);
    return {
        kind: "staff",
        sourceId,
        lineY,
        top,
        bottom,
        bounds: { x: context.originX, y: top, width: context.width, height: bottom - top },
    };
}
export function notehead(event, pitch, pitchIndex, context) {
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
        bounds: { x: x - width / 2, y: y - height / 2, width, height },
    };
}
export function graceNotehead(event, grace, index, count, context, horizontalShift = 0) {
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
        bounds: { x: x - width / 2, y: y - height / 2, width, height },
    };
}
export function unpitchedNotehead(event, context) {
    const pitch = { step: event.displayStep, alter: 0, octave: event.displayOctave };
    const x = eventX(event.onset, event.duration, context, event.onsetPosition);
    const y = pitchY(pitch, context.clef, context.originY, context.staffSpace);
    const position = staffPositionForPitch(pitch, context.clef);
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
        ...(event.instrumentId === undefined ? {} : { instrumentId: event.instrumentId }),
        bounds: { x: x - width / 2, y: y - height / 2, width, height },
    };
}
export function stemForNotehead(head, direction, staffSpace) {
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
        bounds: { x, y: minY, width: STEM_WIDTH * staffSpace, height: Math.abs(endY - startY) },
    };
}
export function restGeometry(event, context) {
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
        bounds: { x: x - width / 2, y: y - height / 2, width, height },
    };
}
export function accidentalGeometry(head, context) {
    if (head.pitch.alter === 0)
        return undefined;
    const width = context.staffSpace * 0.65;
    return {
        kind: "accidental",
        sourceId: head.sourceId,
        eventId: head.eventId,
        pitchIndex: head.pitchIndex,
        alter: head.pitch.alter,
        center: { x: head.bounds.x - width * 0.65, y: head.center.y },
        bounds: { x: head.bounds.x - width * 1.3, y: head.center.y - context.staffSpace * 0.55, width, height: context.staffSpace * 1.1 },
    };
}
export function eventAnchor(head) {
    return {
        eventId: head.eventId,
        x: head.center.x,
        y: head.center.y,
        width: head.bounds.width,
        staffPosition: "staffPosition" in head ? head.staffPosition : 0,
    };
}
export function timingValue(position, fallback) {
    return position === undefined ? fallback : position.numerator / position.denominator;
}
