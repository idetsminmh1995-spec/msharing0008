import { eventX, staffPositionForPitch } from "./primitives.js";
export function beamForHeads(heads, stems, sourceId, staffSpace) {
    if (heads.length < 2 || stems.length < 2)
        return undefined;
    const firstStem = stems[0];
    const lastStem = stems[stems.length - 1];
    if (firstStem === undefined || lastStem === undefined || firstStem.direction !== lastStem.direction)
        return undefined;
    const thickness = staffSpace * 0.35;
    const points = [
        { x: firstStem.end.x, y: firstStem.end.y },
        { x: lastStem.end.x, y: lastStem.end.y },
        { x: lastStem.end.x, y: lastStem.end.y + (firstStem.direction === "up" ? thickness : -thickness) },
        { x: firstStem.end.x, y: firstStem.end.y + (firstStem.direction === "up" ? thickness : -thickness) },
    ];
    return {
        kind: "beam",
        sourceId,
        eventIds: [...new Set(heads.map((head) => head.eventId))],
        direction: firstStem.direction,
        polygon: points,
        bounds: boundsOfPoints(points),
    };
}
export function flagForStem(stem, durationDenominator, staffSpace) {
    if (durationDenominator < 8)
        return undefined;
    return flagForDuration(stem, { numerator: 1, denominator: durationDenominator }, staffSpace);
}
export function flagForDuration(stem, duration, staffSpace) {
    const value = duration.numerator / duration.denominator;
    if (!Number.isFinite(value) || value <= 0 || value >= 1 / 4)
        return undefined;
    const count = Math.max(1, Math.min(4, Math.ceil(Math.log2((1 / 4) / value))));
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
        bounds: { x, y, width, height },
    };
}
export function dotForEvent(event, head, context) {
    if (head === undefined || !isDottedDuration(event))
        return undefined;
    const radius = context.staffSpace * 0.18;
    const center = { x: head.bounds.x + head.bounds.width + radius * 2.2, y: head.center.y };
    return {
        kind: "dot",
        sourceId: event.id,
        eventId: event.id,
        center,
        bounds: { x: center.x - radius, y: center.y - radius, width: radius * 2, height: radius * 2 },
    };
}
export function tieBetween(from, to, sourceId, staffSpace) {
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
        bounds: { x: minX, y: minY, width: Math.abs(end.x - start.x), height: staffSpace * 0.5 },
    };
}
export function slurBetween(from, to, sourceId, staffSpace) {
    const start = { x: from.bounds.x + from.bounds.width, y: from.center.y - staffSpace * 0.15 };
    const end = { x: to.bounds.x, y: to.center.y - staffSpace * 0.15 };
    const control = {
        x: (start.x + end.x) / 2,
        y: Math.min(start.y, end.y) - staffSpace * 1.1,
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
        bounds: { x, y, width: right - x, height: bottom - y },
    };
}
export function directionMark(direction, anchorX, context) {
    const width = Math.max(context.staffSpace, direction.value.length * context.staffSpace * 0.45);
    const y = direction.placement === "below" ? context.originY + context.staffSpace * 5.2 : context.originY - context.staffSpace * 2.2;
    return {
        kind: "direction",
        sourceId: direction.id,
        value: direction.value,
        anchor: { x: anchorX, y },
        bounds: { x: anchorX - width / 2, y: y - context.staffSpace * 0.55, width, height: context.staffSpace * 1.1 },
    };
}
export function textMark(sourceId, value, anchorX, context, below) {
    const width = Math.max(context.staffSpace, value.length * context.staffSpace * 0.42);
    const y = below ? context.originY + context.staffSpace * 6.5 : context.originY - context.staffSpace * 3.5;
    return {
        kind: "text",
        sourceId,
        value,
        anchor: { x: anchorX, y },
        bounds: { x: anchorX - width / 2, y: y - context.staffSpace * 0.5, width, height: context.staffSpace },
    };
}
export function lyricMark(sourceId, value, anchorX, context, verse = "1", verseIndex = 0) {
    const width = Math.max(context.staffSpace, value.length * context.staffSpace * 0.4);
    const y = context.originY + context.staffSpace * (7.6 + verseIndex * 1.2);
    return {
        kind: "lyric",
        sourceId,
        verse,
        value,
        anchor: { x: anchorX, y },
        bounds: { x: anchorX - width / 2, y: y - context.staffSpace * 0.5, width, height: context.staffSpace },
    };
}
export function articulationMark(sourceId, eventId, value, anchorX, index, context) {
    const width = context.staffSpace * Math.max(0.8, Math.min(2.2, value.length * 0.12));
    const y = context.originY - context.staffSpace * (1.8 + index * 0.55);
    return {
        kind: "articulation",
        sourceId,
        eventId,
        value,
        anchor: { x: anchorX, y },
        bounds: { x: anchorX - width / 2, y: y - context.staffSpace * 0.25, width, height: context.staffSpace * 0.5 },
    };
}
export function noteDirection(event, context) {
    return staffPositionForPitch(event.pitch, context.clef) < 4 ? "up" : "down";
}
export function eventXForMark(event, context) {
    return eventX(event.onset, event.duration, context, event.onsetPosition);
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
