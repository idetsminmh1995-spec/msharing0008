import type { Diagnostic } from "../diagnostics.js";
import {
  type Measure,
  type Part,
  type ScoreDocument,
  type ScoreEvent,
  type Staff,
  type Voice,
  validateScore,
} from "../document/model.js";

export interface InsertEventCommand { readonly type: "insert-event"; readonly partId: string; readonly staffId: string; readonly measureId: string; readonly voiceId: string; readonly event: ScoreEvent; readonly index?: number; }
export interface DeleteEventCommand { readonly type: "delete-event"; readonly eventId: string; }
export interface ReplaceEventCommand { readonly type: "replace-event"; readonly eventId: string; readonly event: ScoreEvent; }
export interface UpdateMeasureCommand { readonly type: "update-measure"; readonly measureId: string; readonly changes: Readonly<Partial<Pick<Measure, "meter" | "clef" | "keySignature" | "tempo">>>; }
export interface RenameStaffCommand { readonly type: "rename-staff"; readonly staffId: string; readonly name: string; }
export interface LabelVoiceCommand { readonly type: "label-voice"; readonly voiceId: string; readonly label: string; }
export type ScoreCommand = InsertEventCommand | DeleteEventCommand | ReplaceEventCommand | UpdateMeasureCommand | RenameStaffCommand | LabelVoiceCommand;
export interface CommandResult { readonly document: ScoreDocument; readonly applied: boolean; readonly diagnostics: readonly Diagnostic[]; }

export function applyCommand(document: ScoreDocument, command: ScoreCommand): CommandResult {
  switch (command.type) {
    case "insert-event": return insertEvent(document, command);
    case "delete-event": return deleteEvent(document, command);
    case "replace-event": return replaceEvent(document, command);
    case "update-measure": return updateMeasure(document, command);
    case "rename-staff": return renameStaff(document, command);
    case "label-voice": return labelVoice(document, command);
  }
}

function insertEvent(document: ScoreDocument, command: InsertEventCommand): CommandResult {
  const target = findVoice(document, command.partId, command.staffId, command.measureId, command.voiceId);
  if (target === null) return failure(document, "COMMAND_TARGET_NOT_FOUND", "Insert target voice was not found");
  if (findEvent(document, command.event.id) !== null) return failure(document, "COMMAND_ID_CONFLICT", `Event id already exists: ${command.event.id}`);
  const index = command.index ?? target.voice.events.length;
  if (!Number.isInteger(index) || index < 0 || index > target.voice.events.length) return failure(document, "COMMAND_INVALID_INDEX", `Insert index is outside voice ${command.voiceId}`);
  const events = [...target.voice.events]; events.splice(index, 0, command.event);
  return commitIfValid(document, replaceVoice(document, target, { ...target.voice, events }));
}
function deleteEvent(document: ScoreDocument, command: DeleteEventCommand): CommandResult {
  const target = findEvent(document, command.eventId);
  if (target === null) return failure(document, "COMMAND_TARGET_NOT_FOUND", `Event was not found: ${command.eventId}`);
  return commitIfValid(document, replaceVoice(document, target, { ...target.voice, events: target.voice.events.filter((event) => event.id !== command.eventId) }));
}
function replaceEvent(document: ScoreDocument, command: ReplaceEventCommand): CommandResult {
  const target = findEvent(document, command.eventId);
  if (target === null) return failure(document, "COMMAND_TARGET_NOT_FOUND", `Event was not found: ${command.eventId}`);
  if (command.event.id !== command.eventId) return failure(document, "COMMAND_ID_CONFLICT", "Replacement event must keep the target id");
  return commitIfValid(document, replaceVoice(document, target, { ...target.voice, events: target.voice.events.map((event) => event.id === command.eventId ? command.event : event) }));
}
function updateMeasure(document: ScoreDocument, command: UpdateMeasureCommand): CommandResult {
  const target = findMeasure(document, command.measureId);
  if (target === null) return failure(document, "COMMAND_TARGET_NOT_FOUND", `Measure was not found: ${command.measureId}`);
  return commitIfValid(document, replaceMeasure(document, target, { ...target.measure, ...command.changes }));
}
function renameStaff(document: ScoreDocument, command: RenameStaffCommand): CommandResult {
  const target = findStaff(document, command.staffId);
  if (target === null) return failure(document, "COMMAND_TARGET_NOT_FOUND", `Staff was not found: ${command.staffId}`);
  if (command.name.trim().length === 0) return failure(document, "COMMAND_INVALID_METADATA", "Staff name must not be empty");
  return commitIfValid(document, replaceStaff(document, target, { ...target.staff, name: command.name }));
}
function labelVoice(document: ScoreDocument, command: LabelVoiceCommand): CommandResult {
  const target = findVoiceById(document, command.voiceId);
  if (target === null) return failure(document, "COMMAND_TARGET_NOT_FOUND", `Voice was not found: ${command.voiceId}`);
  if (command.label.trim().length === 0) return failure(document, "COMMAND_INVALID_METADATA", "Voice label must not be empty");
  return commitIfValid(document, replaceVoice(document, target, { ...target.voice, label: command.label }));
}
function commitIfValid(original: ScoreDocument, candidate: ScoreDocument): CommandResult {
  const diagnostics = validateScore(candidate);
  return diagnostics.some((diagnostic) => diagnostic.severity === "error")
    ? { document: original, applied: false, diagnostics }
    : { document: candidate, applied: true, diagnostics };
}
function failure(document: ScoreDocument, code: string, message: string): CommandResult { return { document, applied: false, diagnostics: [{ severity: "error", code, message }] }; }

interface VoiceTarget { readonly part: Part; readonly staff: Staff; readonly measure: Measure; readonly voice: Voice; }
function findVoice(document: ScoreDocument, partId: string, staffId: string, measureId: string, voiceId: string): VoiceTarget | null {
  for (const part of document.parts) for (const staff of part.staves) for (const measure of staff.measures) {
    const voice = part.id === partId && staff.id === staffId && measure.id === measureId ? measure.voices.find((candidate) => candidate.id === voiceId) : undefined;
    if (voice !== undefined) return { part, staff, measure, voice };
  }
  return null;
}
function findVoiceById(document: ScoreDocument, voiceId: string): VoiceTarget | null {
  for (const part of document.parts) for (const staff of part.staves) for (const measure of staff.measures) {
    const voice = measure.voices.find((candidate) => candidate.id === voiceId);
    if (voice !== undefined) return { part, staff, measure, voice };
  }
  return null;
}
function findEvent(document: ScoreDocument, eventId: string): VoiceTarget | null {
  for (const part of document.parts) for (const staff of part.staves) for (const measure of staff.measures) {
    const voice = measure.voices.find((candidate) => candidate.events.some((event) => event.id === eventId));
    if (voice !== undefined) return { part, staff, measure, voice };
  }
  return null;
}
function findMeasure(document: ScoreDocument, measureId: string): VoiceTarget | null {
  for (const part of document.parts) for (const staff of part.staves) for (const measure of staff.measures) {
    if (measure.id === measureId) return { part, staff, measure, voice: measure.voices[0] as Voice };
  }
  return null;
}
function findStaff(document: ScoreDocument, staffId: string): VoiceTarget | null {
  for (const part of document.parts) for (const staff of part.staves) {
    if (staff.id === staffId) return { part, staff, measure: staff.measures[0] as Measure, voice: staff.measures[0]?.voices[0] as Voice };
  }
  return null;
}
function replaceVoice(document: ScoreDocument, target: VoiceTarget, voice: Voice): ScoreDocument {
  return { ...document, parts: document.parts.map((part) => part.id !== target.part.id ? part : { ...part, staves: part.staves.map((staff) => staff.id !== target.staff.id ? staff : { ...staff, measures: staff.measures.map((measure) => measure.id !== target.measure.id ? measure : { ...measure, voices: measure.voices.map((candidate) => candidate.id === target.voice.id ? voice : candidate) }) }) }) };
}
function replaceMeasure(document: ScoreDocument, target: VoiceTarget, measure: Measure): ScoreDocument {
  return { ...document, parts: document.parts.map((part) => part.id !== target.part.id ? part : { ...part, staves: part.staves.map((staff) => staff.id !== target.staff.id ? staff : { ...staff, measures: staff.measures.map((candidate) => candidate.id === target.measure.id ? measure : candidate) }) }) };
}
function replaceStaff(document: ScoreDocument, target: VoiceTarget, staff: Staff): ScoreDocument {
  return { ...document, parts: document.parts.map((part) => part.id !== target.part.id ? part : { ...part, staves: part.staves.map((candidate) => candidate.id === target.staff.id ? staff : candidate) }) };
}
