import type { Diagnostic } from "../diagnostics.js";
import {
  type DirectionMark,
  type Measure,
  type Part,
  type ScoreDocument,
  type ScoreEvent,
  type Staff,
  type Voice,
  validateScore,
} from "../document/model.js";
import type { Pitch, WrittenDuration } from "../music/primitives.js";

export interface InsertEventCommand { readonly type: "insert-event"; readonly partId: string; readonly staffId: string; readonly measureId: string; readonly voiceId: string; readonly event: ScoreEvent; readonly index?: number; }
export interface DeleteEventCommand { readonly type: "delete-event"; readonly eventId: string; }
export interface ReplaceEventCommand { readonly type: "replace-event"; readonly eventId: string; readonly event: ScoreEvent; }
export interface SetEventPitchCommand { readonly type: "set-event-pitch"; readonly eventId: string; readonly pitch: Pitch; }
export interface SetChordPitchCommand { readonly type: "set-chord-pitch"; readonly eventId: string; readonly pitchIndex: number; readonly pitch: Pitch; }
export interface SetEventDurationCommand { readonly type: "set-event-duration"; readonly eventId: string; readonly duration: WrittenDuration; }
export interface MoveEventCommand { readonly type: "move-event"; readonly eventId: string; readonly partId: string; readonly staffId: string; readonly measureId: string; readonly voiceId: string; readonly index?: number; }
export interface UpdateMeasureCommand { readonly type: "update-measure"; readonly measureId: string; readonly changes: Readonly<Partial<Pick<Measure, "meter" | "clef" | "keySignature" | "tempo">>>; }
export interface RenameStaffCommand { readonly type: "rename-staff"; readonly staffId: string; readonly name: string; }
export interface LabelVoiceCommand { readonly type: "label-voice"; readonly voiceId: string; readonly label: string; }
export interface AddPartCommand { readonly type: "add-part"; readonly part: Part; readonly index?: number; }
export interface RemovePartCommand { readonly type: "remove-part"; readonly partId: string; }
export interface AddStaffCommand { readonly type: "add-staff"; readonly partId: string; readonly staff: Staff; readonly index?: number; }
export interface RemoveStaffCommand { readonly type: "remove-staff"; readonly staffId: string; }
export interface AddMeasureCommand { readonly type: "add-measure"; readonly staffId: string; readonly measure: Measure; readonly index?: number; }
export interface RemoveMeasureCommand { readonly type: "remove-measure"; readonly measureId: string; }
export interface AddVoiceCommand { readonly type: "add-voice"; readonly measureId: string; readonly voice: Voice; readonly index?: number; }
export interface RemoveVoiceCommand { readonly type: "remove-voice"; readonly voiceId: string; }
export interface AddDirectionCommand { readonly type: "add-direction"; readonly measureId: string; readonly direction: DirectionMark; readonly index?: number; }
export interface UpdateDirectionCommand { readonly type: "update-direction"; readonly directionId: string; readonly changes: Readonly<Partial<Pick<DirectionMark, "kind" | "value" | "placement">>>; }
export interface RemoveDirectionCommand { readonly type: "remove-direction"; readonly directionId: string; }
export type ScoreCommand = InsertEventCommand | DeleteEventCommand | ReplaceEventCommand | SetEventPitchCommand | SetChordPitchCommand | SetEventDurationCommand | MoveEventCommand | UpdateMeasureCommand | RenameStaffCommand | LabelVoiceCommand | AddPartCommand | RemovePartCommand | AddStaffCommand | RemoveStaffCommand | AddMeasureCommand | RemoveMeasureCommand | AddVoiceCommand | RemoveVoiceCommand | AddDirectionCommand | UpdateDirectionCommand | RemoveDirectionCommand;
export interface CommandResult { readonly document: ScoreDocument; readonly applied: boolean; readonly diagnostics: readonly Diagnostic[]; }

export function applyCommand(document: ScoreDocument, command: ScoreCommand): CommandResult {
  switch (command.type) {
    case "insert-event": return insertEvent(document, command);
    case "delete-event": return deleteEvent(document, command);
    case "replace-event": return replaceEvent(document, command);
    case "set-event-pitch": return setEventPitch(document, command);
    case "set-chord-pitch": return setChordPitch(document, command);
    case "set-event-duration": return setEventDuration(document, command);
    case "move-event": return moveEvent(document, command);
    case "update-measure": return updateMeasure(document, command);
    case "rename-staff": return renameStaff(document, command);
    case "label-voice": return labelVoice(document, command);
    case "add-part": return addPart(document, command);
    case "remove-part": return removePart(document, command);
    case "add-staff": return addStaff(document, command);
    case "remove-staff": return removeStaff(document, command);
    case "add-measure": return addMeasure(document, command);
    case "remove-measure": return removeMeasure(document, command);
    case "add-voice": return addVoice(document, command);
    case "remove-voice": return removeVoice(document, command);
    case "add-direction": return addDirection(document, command);
    case "update-direction": return updateDirection(document, command);
    case "remove-direction": return removeDirection(document, command);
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
function setEventPitch(document: ScoreDocument, command: SetEventPitchCommand): CommandResult {
  const target = findEvent(document, command.eventId);
  if (target === null) return failure(document, "COMMAND_TARGET_NOT_FOUND", `Event was not found: ${command.eventId}`);
  const event = target.voice.events.find((candidate) => candidate.id === command.eventId);
  if (event?.kind !== "note") return failure(document, "COMMAND_EVENT_KIND_MISMATCH", "Pitch can only be changed on a single-note event");
  return commitIfValid(document, replaceVoice(document, target, {
    ...target.voice,
    events: target.voice.events.map((candidate) => candidate.id === command.eventId ? { ...event, pitch: command.pitch } : candidate),
  }));
}
function setChordPitch(document: ScoreDocument, command: SetChordPitchCommand): CommandResult {
  const target = findEvent(document, command.eventId);
  if (target === null) return failure(document, "COMMAND_TARGET_NOT_FOUND", `Event was not found: ${command.eventId}`);
  const event = target.voice.events.find((candidate) => candidate.id === command.eventId);
  if (event?.kind !== "chord") return failure(document, "COMMAND_EVENT_KIND_MISMATCH", "Chord pitch can only be changed on a chord event");
  if (!Number.isInteger(command.pitchIndex) || command.pitchIndex < 0 || command.pitchIndex >= event.pitches.length) {
    return failure(document, "COMMAND_INVALID_INDEX", `Pitch index is outside chord ${command.eventId}`);
  }
  const pitches = event.pitches.map((pitch, index) => index === command.pitchIndex ? command.pitch : pitch);
  return commitIfValid(document, replaceVoice(document, target, {
    ...target.voice,
    events: target.voice.events.map((candidate) => candidate.id === command.eventId ? { ...event, pitches } : candidate),
  }));
}
function setEventDuration(document: ScoreDocument, command: SetEventDurationCommand): CommandResult {
  const target = findEvent(document, command.eventId);
  if (target === null) return failure(document, "COMMAND_TARGET_NOT_FOUND", `Event was not found: ${command.eventId}`);
  return commitIfValid(document, replaceVoice(document, target, {
    ...target.voice,
    events: target.voice.events.map((event) => event.id === command.eventId ? { ...event, duration: command.duration } : event),
  }));
}
function moveEvent(document: ScoreDocument, command: MoveEventCommand): CommandResult {
  const source = findEvent(document, command.eventId);
  if (source === null) return failure(document, "COMMAND_TARGET_NOT_FOUND", `Event was not found: ${command.eventId}`);
  const destination = findVoice(document, command.partId, command.staffId, command.measureId, command.voiceId);
  if (destination === null) return failure(document, "COMMAND_TARGET_NOT_FOUND", "Move destination voice was not found");

  const movedEvent = source.voice.events.find((event) => event.id === command.eventId);
  if (movedEvent === undefined) return failure(document, "COMMAND_TARGET_NOT_FOUND", `Event was not found: ${command.eventId}`);
  const sourceEvents = source.voice.events.filter((event) => event.id !== command.eventId);
  const withoutEvent = replaceVoice(document, source, { ...source.voice, events: sourceEvents });
  const target = findVoice(withoutEvent, command.partId, command.staffId, command.measureId, command.voiceId);
  if (target === null) return failure(document, "COMMAND_TARGET_NOT_FOUND", "Move destination voice was not found");
  const index = command.index ?? target.voice.events.length;
  if (!Number.isInteger(index) || index < 0 || index > target.voice.events.length) {
    return failure(document, "COMMAND_INVALID_INDEX", `Move index is outside voice ${command.voiceId}`);
  }
  const events = [...target.voice.events];
  events.splice(index, 0, movedEvent);
  return commitIfValid(document, replaceVoice(withoutEvent, target, { ...target.voice, events }));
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
function addPart(document: ScoreDocument, command: AddPartCommand): CommandResult {
  if (hasId(document, command.part.id)) return failure(document, "COMMAND_ID_CONFLICT", `Id already exists: ${command.part.id}`);
  const index = insertionIndex(command.index, document.parts.length);
  if (index === null) return failure(document, "COMMAND_INVALID_INDEX", "Part insertion index is out of range");
  const parts = [...document.parts]; parts.splice(index, 0, command.part);
  return commitIfValid(document, { ...document, parts });
}
function removePart(document: ScoreDocument, command: RemovePartCommand): CommandResult {
  const index = document.parts.findIndex((part) => part.id === command.partId);
  if (index < 0) return failure(document, "COMMAND_TARGET_NOT_FOUND", `Part was not found: ${command.partId}`);
  if (document.parts.length === 1) return failure(document, "COMMAND_MINIMUM_STRUCTURE", "Cannot remove the last part");
  return commitIfValid(document, { ...document, parts: document.parts.filter((part) => part.id !== command.partId) });
}
function addStaff(document: ScoreDocument, command: AddStaffCommand): CommandResult {
  const part = document.parts.find((candidate) => candidate.id === command.partId);
  if (part === undefined) return failure(document, "COMMAND_TARGET_NOT_FOUND", `Part was not found: ${command.partId}`);
  if (hasId(document, command.staff.id)) return failure(document, "COMMAND_ID_CONFLICT", `Id already exists: ${command.staff.id}`);
  const index = insertionIndex(command.index, part.staves.length);
  if (index === null) return failure(document, "COMMAND_INVALID_INDEX", "Staff insertion index is out of range");
  const staves = [...part.staves]; staves.splice(index, 0, command.staff);
  return commitIfValid(document, { ...document, parts: document.parts.map((item) => item.id === part.id ? { ...part, staves } : item) });
}
function removeStaff(document: ScoreDocument, command: RemoveStaffCommand): CommandResult {
  const part = document.parts.find((candidate) => candidate.staves.some((staff) => staff.id === command.staffId));
  if (part === undefined) return failure(document, "COMMAND_TARGET_NOT_FOUND", `Staff was not found: ${command.staffId}`);
  if (part.staves.length === 1) return failure(document, "COMMAND_MINIMUM_STRUCTURE", "Cannot remove the last staff in a part");
  return commitIfValid(document, { ...document, parts: document.parts.map((item) => item.id === part.id ? { ...part, staves: part.staves.filter((staff) => staff.id !== command.staffId) } : item) });
}
function addMeasure(document: ScoreDocument, command: AddMeasureCommand): CommandResult {
  const target = findStaff(document, command.staffId);
  if (target === null) return failure(document, "COMMAND_TARGET_NOT_FOUND", `Staff was not found: ${command.staffId}`);
  if (hasId(document, command.measure.id)) return failure(document, "COMMAND_ID_CONFLICT", `Id already exists: ${command.measure.id}`);
  const index = insertionIndex(command.index, target.staff.measures.length);
  if (index === null) return failure(document, "COMMAND_INVALID_INDEX", "Measure insertion index is out of range");
  const measures = [...target.staff.measures]; measures.splice(index, 0, command.measure);
  return commitIfValid(document, replaceStaff(document, target, { ...target.staff, measures }));
}
function removeMeasure(document: ScoreDocument, command: RemoveMeasureCommand): CommandResult {
  const target = findMeasure(document, command.measureId);
  if (target === null) return failure(document, "COMMAND_TARGET_NOT_FOUND", `Measure was not found: ${command.measureId}`);
  if (target.staff.measures.length === 1) return failure(document, "COMMAND_MINIMUM_STRUCTURE", "Cannot remove the last measure in a staff");
  return commitIfValid(document, replaceStaff(document, target, { ...target.staff, measures: target.staff.measures.filter((measure) => measure.id !== command.measureId) }));
}
function addVoice(document: ScoreDocument, command: AddVoiceCommand): CommandResult {
  const target = findMeasure(document, command.measureId);
  if (target === null) return failure(document, "COMMAND_TARGET_NOT_FOUND", `Measure was not found: ${command.measureId}`);
  if (hasId(document, command.voice.id)) return failure(document, "COMMAND_ID_CONFLICT", `Id already exists: ${command.voice.id}`);
  const index = insertionIndex(command.index, target.measure.voices.length);
  if (index === null) return failure(document, "COMMAND_INVALID_INDEX", "Voice insertion index is out of range");
  const voices = [...target.measure.voices]; voices.splice(index, 0, command.voice);
  return commitIfValid(document, replaceMeasure(document, target, { ...target.measure, voices }));
}
function removeVoice(document: ScoreDocument, command: RemoveVoiceCommand): CommandResult {
  const target = findVoiceById(document, command.voiceId);
  if (target === null) return failure(document, "COMMAND_TARGET_NOT_FOUND", `Voice was not found: ${command.voiceId}`);
  if (target.measure.voices.length === 1) return failure(document, "COMMAND_MINIMUM_STRUCTURE", "Cannot remove the last voice in a measure");
  return commitIfValid(document, replaceMeasure(document, target, { ...target.measure, voices: target.measure.voices.filter((voice) => voice.id !== command.voiceId) }));
}
function addDirection(document: ScoreDocument, command: AddDirectionCommand): CommandResult {
  const target = findMeasure(document, command.measureId);
  if (target === null) return failure(document, "COMMAND_TARGET_NOT_FOUND", `Measure was not found: ${command.measureId}`);
  if (hasId(document, command.direction.id)) return failure(document, "COMMAND_ID_CONFLICT", `Id already exists: ${command.direction.id}`);
  const directions = [...(target.measure.directions ?? [])];
  const index = insertionIndex(command.index, directions.length);
  if (index === null) return failure(document, "COMMAND_INVALID_INDEX", "Direction insertion index is out of range");
  directions.splice(index, 0, command.direction);
  return commitIfValid(document, replaceMeasure(document, target, { ...target.measure, directions }));
}
function updateDirection(document: ScoreDocument, command: UpdateDirectionCommand): CommandResult {
  const target = findDirection(document, command.directionId);
  if (target === null) return failure(document, "COMMAND_TARGET_NOT_FOUND", `Direction was not found: ${command.directionId}`);
  if (command.changes.value !== undefined && command.changes.value.trim().length === 0) return failure(document, "COMMAND_INVALID_METADATA", "Direction value must not be empty");
  const directions = (target.measure.directions ?? []).map((direction) => direction.id === command.directionId ? { ...direction, ...command.changes } : direction);
  return commitIfValid(document, replaceMeasure(document, target, { ...target.measure, directions }));
}
function removeDirection(document: ScoreDocument, command: RemoveDirectionCommand): CommandResult {
  const target = findDirection(document, command.directionId);
  if (target === null) return failure(document, "COMMAND_TARGET_NOT_FOUND", `Direction was not found: ${command.directionId}`);
  return commitIfValid(document, replaceMeasure(document, target, { ...target.measure, directions: (target.measure.directions ?? []).filter((direction) => direction.id !== command.directionId) }));
}
function findDirection(document: ScoreDocument, directionId: string): VoiceTarget | null {
  for (const part of document.parts) for (const staff of part.staves) for (const measure of staff.measures) {
    if (measure.directions?.some((direction) => direction.id === directionId)) return { part, staff, measure, voice: measure.voices[0] as Voice };
  }
  return null;
}

function insertionIndex(requested: number | undefined, length: number): number | null {
  const index = requested ?? length;
  return Number.isInteger(index) && index >= 0 && index <= length ? index : null;
}
function hasId(document: ScoreDocument, id: string): boolean {
  return document.parts.some((part) => part.id === id || part.staves.some((staff) => staff.id === id || staff.measures.some((measure) => measure.id === id || (measure.directions ?? []).some((direction) => direction.id === id) || measure.voices.some((voice) => voice.id === id || voice.events.some((event) => event.id === id)))));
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

export interface CommandParseResult {
  readonly command: ScoreCommand | null;
  readonly diagnostics: readonly Diagnostic[];
}

export interface SerializedCommandEnvelope {
  readonly format: "m-sharing-notation-command";
  readonly version: 1;
  readonly command: ScoreCommand;
}

/** Serialize a command in a versioned envelope with recursively sorted keys. */
export function serializeCommand(command: ScoreCommand): string {
  const envelope: SerializedCommandEnvelope = { format: "m-sharing-notation-command", version: 1, command };
  return JSON.stringify(sortObjectKeys(envelope));
}

/** Parse an untrusted serialized command without throwing. */
export function parseCommand(source: string): CommandParseResult {
  let value: unknown;
  try {
    value = JSON.parse(source) as unknown;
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

function commandDiagnostic(code: string, message: string): Diagnostic {
  return { severity: "error", code, message };
}

function isScoreCommand(value: unknown): value is ScoreCommand {
  if (!isRecord(value) || typeof value.type !== "string") return false;
  switch (value.type) {
    case "insert-event":
      return typeof value.partId === "string" && typeof value.staffId === "string"
        && typeof value.measureId === "string" && typeof value.voiceId === "string"
        && isScoreEventShape(value.event)
        && (value.index === undefined || Number.isInteger(value.index));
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
      return typeof value.eventId === "string" && typeof value.partId === "string"
        && typeof value.staffId === "string" && typeof value.measureId === "string"
        && typeof value.voiceId === "string" && (value.index === undefined || Number.isInteger(value.index));
    case "update-measure":
      return typeof value.measureId === "string" && isMeasureChangesShape(value.changes);
    case "rename-staff":
      return typeof value.staffId === "string" && typeof value.name === "string";
    case "label-voice":
      return typeof value.voiceId === "string" && typeof value.label === "string";
    case "add-part":
      return isPartShape(value.part) && (value.index === undefined || Number.isInteger(value.index));
    case "remove-part": return typeof value.partId === "string";
    case "add-staff":
      return typeof value.partId === "string" && isStaffShape(value.staff) && (value.index === undefined || Number.isInteger(value.index));
    case "remove-staff": return typeof value.staffId === "string";
    case "add-measure":
      return typeof value.staffId === "string" && isMeasureShape(value.measure) && (value.index === undefined || Number.isInteger(value.index));
    case "remove-measure": return typeof value.measureId === "string";
    case "add-voice":
      return typeof value.measureId === "string" && isVoiceShape(value.voice) && (value.index === undefined || Number.isInteger(value.index));
    case "remove-voice": return typeof value.voiceId === "string";
    case "add-direction": return typeof value.measureId === "string" && isDirectionShape(value.direction) && (value.index === undefined || Number.isInteger(value.index));
    case "update-direction": return typeof value.directionId === "string" && isDirectionChangesShape(value.changes);
    case "remove-direction": return typeof value.directionId === "string";
    default:
      return false;
  }
}

function isDirectionShape(value: unknown): value is DirectionMark {
  return isRecord(value) && typeof value.id === "string" && (value.kind === "tempo" || value.kind === "dynamic" || value.kind === "text") && typeof value.value === "string" && (value.placement === undefined || value.placement === "above" || value.placement === "below");
}
function isDirectionChangesShape(value: unknown): boolean {
  if (!isRecord(value) || Object.keys(value).some((key) => !["kind", "value", "placement"].includes(key))) return false;
  return (value.kind === undefined || value.kind === "tempo" || value.kind === "dynamic" || value.kind === "text") && (value.value === undefined || typeof value.value === "string") && (value.placement === undefined || value.placement === "above" || value.placement === "below");
}

function isPartShape(value: unknown): value is Part {
  return isRecord(value) && typeof value.id === "string" && typeof value.name === "string" && Array.isArray(value.staves) && value.staves.every(isStaffShape);
}
function isStaffShape(value: unknown): value is Staff {
  return isRecord(value) && typeof value.id === "string" && typeof value.name === "string" && Array.isArray(value.measures) && value.measures.every(isMeasureShape);
}
function isMeasureShape(value: unknown): value is Measure {
  return isRecord(value) && typeof value.id === "string" && typeof value.number === "number" && isRecord(value.meter) && typeof value.meter.beats === "number" && typeof value.meter.beatUnit === "number" && isRecord(value.clef) && typeof value.clef.sign === "string" && isRecord(value.keySignature) && typeof value.keySignature.fifths === "number" && typeof value.keySignature.mode === "string" && Array.isArray(value.voices) && value.voices.every(isVoiceShape);
}
function isVoiceShape(value: unknown): value is Voice {
  return isRecord(value) && typeof value.id === "string" && Array.isArray(value.events) && value.events.every(isScoreEventShape) && (value.label === undefined || typeof value.label === "string");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isScoreEventShape(value: unknown): value is ScoreEvent {
  if (!isRecord(value) || typeof value.id !== "string" || !isRecord(value.duration)
      || typeof value.duration.numerator !== "number" || typeof value.duration.denominator !== "number") return false;
  if (value.kind === "note") return isPitchShape(value.pitch);
  if (value.kind === "rest") return true;
  if (value.kind === "unpitched") return typeof value.displayStep === "string" && "ABCDEFG".includes(value.displayStep) && typeof value.displayOctave === "number" && (value.instrumentId === undefined || typeof value.instrumentId === "string");
  return value.kind === "chord" && Array.isArray(value.pitches) && value.pitches.length > 0 && value.pitches.every(isPitchShape)
    && (value.pitchTies === undefined || (Array.isArray(value.pitchTies) && value.pitchTies.length === value.pitches.length && value.pitchTies.every((tie) => isRecord(tie) && Object.keys(tie).every((key) => key === "tieStart" || key === "tieStop") && (tie.tieStart === undefined || typeof tie.tieStart === "boolean") && (tie.tieStop === undefined || typeof tie.tieStop === "boolean"))));
}

function isPitchShape(value: unknown): boolean {
  return isRecord(value) && typeof value.step === "string" && "ABCDEFG".includes(value.step)
    && typeof value.alter === "number" && typeof value.octave === "number";
}

function isDurationShape(value: unknown): value is WrittenDuration {
  return isRecord(value) && typeof value.numerator === "number" && typeof value.denominator === "number";
}

function isMeasureChangesShape(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const allowedKeys = new Set(["meter", "clef", "keySignature", "tempo"]);
  if (Object.keys(value).some((key) => !allowedKeys.has(key))) return false;
  if (value.meter !== undefined && (!isRecord(value.meter) || typeof value.meter.beats !== "number" || typeof value.meter.beatUnit !== "number")) return false;
  if (value.clef !== undefined && (!isRecord(value.clef) || typeof value.clef.sign !== "string")) return false;
  if (value.keySignature !== undefined && (!isRecord(value.keySignature) || typeof value.keySignature.fifths !== "number" || typeof value.keySignature.mode !== "string")) return false;
  if (value.tempo !== undefined && (!isRecord(value.tempo) || typeof value.tempo.beatsPerMinute !== "number" || typeof value.tempo.beatUnit !== "number")) return false;
  return true;
}

function sortObjectKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortObjectKeys);
  if (!isRecord(value)) return value;
  return Object.fromEntries(Object.keys(value).sort().map((key) => [key, sortObjectKeys(value[key])]));
}
