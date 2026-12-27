import { addFractions, compareFractions, fraction, type Fraction } from "../fraction.js";
import type {
  Diagnostic, Measure, Part, ScoreDocument, ScoreEvent, Staff, Voice,
} from "../model.js";
import { validateScore } from "../validate.js";

export interface EditContext {
  readonly sourceId?: string;
}

export interface EditResult {
  readonly applied: boolean;
  readonly score: ScoreDocument;
  readonly diagnostics: readonly Diagnostic[];
}

export interface InsertEventCommand {
  readonly type: "insert-event";
  readonly partId: string;
  readonly staffId: string;
  readonly measureId: string;
  readonly voiceId: string;
  readonly event: ScoreEvent;
}

export interface ReplaceEventCommand {
  readonly type: "replace-event";
  readonly eventId: string;
  readonly event: ScoreEvent;
}

export interface AddMeasureCommand {
  readonly type: "add-measure";
  readonly staffId: string;
  readonly index: number;
  readonly measure: Measure;
}

export interface AddVoiceCommand {
  readonly type: "add-voice";
  readonly measureId: string;
  readonly index: number;
  readonly voice: Voice;
}

export type ScoreCommand = InsertEventCommand | ReplaceEventCommand | AddMeasureCommand | AddVoiceCommand;

const zero = fraction(0, 1);

function diagnostic(code: string, message: string, path?: string): Diagnostic {
  return { code, severity: "error", message, ...(path === undefined ? {} : { path }) };
}

function failure(score: ScoreDocument, diagnostics: readonly Diagnostic[]): EditResult {
  return { applied: false, score, diagnostics };
}

function success(score: ScoreDocument, diagnostics: readonly Diagnostic[] = []): EditResult {
  return { applied: true, score, diagnostics };
}

function findStaff(score: ScoreDocument, staffId: string): { part: Part; staff: Staff } | undefined {
  for (const part of score.parts) {
    const staff = part.staves.find((candidate) => candidate.id === staffId);
    if (staff !== undefined) return { part, staff };
  }
  return undefined;
}

function findMeasure(score: ScoreDocument, measureId: string): { part: Part; staff: Staff; measure: Measure } | undefined {
  for (const part of score.parts) {
    for (const staff of part.staves) {
      const measure = staff.measures.find((candidate) => candidate.id === measureId);
      if (measure !== undefined) return { part, staff, measure };
    }
  }
  return undefined;
}

function allIds(score: ScoreDocument): Set<string> {
  const ids = new Set<string>([score.id, ...score.instruments.map((instrument) => instrument.id)]);
  for (const part of score.parts) {
    ids.add(part.id);
    for (const staff of part.staves) {
      ids.add(staff.id);
      for (const measure of staff.measures) {
        ids.add(measure.id);
        for (const voice of measure.voices) {
          ids.add(voice.id);
          for (const event of voice.events) {
            ids.add(event.id);
            if (event.kind === "chord") for (const tone of event.tones) ids.add(tone.id);
          }
        }
      }
    }
  }
  return ids;
}

function eventIds(event: ScoreEvent): readonly string[] {
  return event.kind === "chord" ? [event.id, ...event.tones.map((tone) => tone.id)] : [event.id];
}

function checkNewIds(score: ScoreDocument, records: readonly { id: string }[], path: string): Diagnostic[] {
  const ids = allIds(score);
  const diagnostics: Diagnostic[] = [];
  for (const record of records) {
    for (const id of [record.id]) {
      if (ids.has(id)) diagnostics.push(diagnostic("EDIT_DUPLICATE_ID", `ID ${id} already exists`, `${path}.id`));
      ids.add(id);
    }
  }
  return diagnostics;
}

function validateCandidate(original: ScoreDocument, candidate: ScoreDocument, context?: EditContext): EditResult {
  const diagnostics = validateScore(candidate);
  const errors = diagnostics.filter((item) => item.severity === "error");
  if (errors.length > 0) return failure(original, diagnostics);
  return success(candidate);
}

function replacePart(score: ScoreDocument, partId: string, replace: (part: Part) => Part): ScoreDocument {
  return { ...score, parts: score.parts.map((part) => part.id === partId ? replace(part) : part) };
}

function insertEvent(score: ScoreDocument, command: InsertEventCommand, context?: EditContext): EditResult {
  const location = score.parts.find((part) => part.id === command.partId)?.staves.find((staff) => staff.id === command.staffId);
  const measure = location?.measures.find((item) => item.id === command.measureId);
  const voice = measure?.voices.find((item) => item.id === command.voiceId);
  if (location === undefined || measure === undefined || voice === undefined) {
    return failure(score, [diagnostic("EDIT_TARGET_NOT_FOUND", "Insert target part, staff, measure, or voice was not found")]);
  }
  const ids = eventIds(command.event);
  const duplicateDiagnostics = checkNewIds(score, ids.map((id) => ({ id })), "event");
  if (duplicateDiagnostics.length > 0) return failure(score, duplicateDiagnostics);
  if (compareFractions(command.event.position, zero) < 0) {
    return failure(score, [diagnostic("EDIT_INVALID_EVENT", "Event position must be non-negative", "event.position")]);
  }
  if (measure.length !== undefined && compareFractions(addFractions(command.event.position, command.event.duration), measure.length) > 0) {
    return failure(score, [diagnostic("EDIT_MEASURE_OVERFLOW", "Event extends beyond the measure length", "event")]);
  }
  const events = [...voice.events, command.event].sort((left, right) => compareFractions(left.position, right.position) || left.id.localeCompare(right.id));
  const candidate = replacePart(score, command.partId, (part) => ({
    ...part,
    staves: part.staves.map((staff) => staff.id !== command.staffId ? staff : {
      ...staff,
      measures: staff.measures.map((item) => item.id !== command.measureId ? item : {
        ...item,
        voices: item.voices.map((itemVoice) => itemVoice.id === command.voiceId ? { ...itemVoice, events } : itemVoice),
      }),
    }),
  }));
  return validateCandidate(score, candidate, context);
}

function replaceEvent(score: ScoreDocument, command: ReplaceEventCommand, context?: EditContext): EditResult {
  let found = false;
  let mismatch = false;
  const candidate: ScoreDocument = {
    ...score,
    parts: score.parts.map((part) => ({
      ...part,
      staves: part.staves.map((staff) => ({
        ...staff,
        measures: staff.measures.map((measure) => ({
          ...measure,
          voices: measure.voices.map((voice) => ({
            ...voice,
            events: voice.events.map((event) => {
              if (event.id !== command.eventId) return event;
              found = true;
              if (command.event.id !== command.eventId) {
                mismatch = true;
                return event;
              }
              return command.event;
            }),
          })),
        })),
      })),
    })),
  };
  if (!found) return failure(score, [diagnostic("EDIT_TARGET_NOT_FOUND", `Event ${command.eventId} was not found`, "eventId")]);
  if (mismatch) return failure(score, [diagnostic("EDIT_EVENT_ID_MISMATCH", "Replacement event ID must match the target event", "event.id")]);
  return validateCandidate(score, candidate, context);
}

function addMeasure(score: ScoreDocument, command: AddMeasureCommand, context?: EditContext): EditResult {
  const location = findStaff(score, command.staffId);
  if (location === undefined) return failure(score, [diagnostic("EDIT_TARGET_NOT_FOUND", `Staff ${command.staffId} was not found`, "staffId")]);
  if (!Number.isInteger(command.index) || command.index < 0 || command.index > location.staff.measures.length) {
    return failure(score, [diagnostic("EDIT_INVALID_INDEX", "Measure index is outside the staff", "index")]);
  }
  const duplicateDiagnostics = checkNewIds(score, [{ id: command.measure.id }], "measure");
  if (duplicateDiagnostics.length > 0) return failure(score, duplicateDiagnostics);
  const measures = [...location.staff.measures];
  measures.splice(command.index, 0, command.measure);
  const candidate = replacePart(score, location.part.id, (part) => ({
    ...part,
    staves: part.staves.map((staff) => staff.id === command.staffId ? { ...staff, measures } : staff),
  }));
  return validateCandidate(score, candidate, context);
}

function addVoice(score: ScoreDocument, command: AddVoiceCommand, context?: EditContext): EditResult {
  const location = findMeasure(score, command.measureId);
  if (location === undefined) return failure(score, [diagnostic("EDIT_TARGET_NOT_FOUND", `Measure ${command.measureId} was not found`, "measureId")]);
  if (!Number.isInteger(command.index) || command.index < 0 || command.index > location.measure.voices.length) {
    return failure(score, [diagnostic("EDIT_INVALID_INDEX", "Voice index is outside the measure", "index")]);
  }
  const duplicateDiagnostics = checkNewIds(score, [{ id: command.voice.id }], "voice");
  if (duplicateDiagnostics.length > 0) return failure(score, duplicateDiagnostics);
  const voices = [...location.measure.voices];
  voices.splice(command.index, 0, command.voice);
  const candidate = replacePart(score, location.part.id, (part) => ({
    ...part,
    staves: part.staves.map((staff) => staff.id === location.staff.id ? {
      ...staff,
      measures: staff.measures.map((measure) => measure.id === command.measureId ? { ...measure, voices } : measure),
    } : staff),
  }));
  return validateCandidate(score, candidate, context);
}

export function applyCommand(score: ScoreDocument, command: ScoreCommand, context?: EditContext): EditResult {
  switch ((command as { type?: unknown })?.type) {
    case "insert-event": return insertEvent(score, command as InsertEventCommand, context);
    case "replace-event": return replaceEvent(score, command as ReplaceEventCommand, context);
    case "add-measure": return addMeasure(score, command as AddMeasureCommand, context);
    case "add-voice": return addVoice(score, command as AddVoiceCommand, context);
    default: return failure(score, [diagnostic("EDIT_COMMAND_UNKNOWN", "Unsupported score command")]);
  }
}

export function applyTransaction(score: ScoreDocument, commands: readonly ScoreCommand[], context?: EditContext): EditResult {
  let current = score;
  const diagnostics: Diagnostic[] = [];
  for (const command of commands) {
    const result = applyCommand(current, command, context);
    diagnostics.push(...result.diagnostics);
    if (!result.applied) {
      return failure(score, [...diagnostics, diagnostic("EDIT_TRANSACTION_ABORTED", "Transaction aborted; no command was committed")]);
    }
    current = result.score;
  }
  return success(current, diagnostics);
}
