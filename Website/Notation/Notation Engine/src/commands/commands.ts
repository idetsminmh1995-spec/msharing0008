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

export interface InsertEventCommand {
  readonly type: "insert-event";
  readonly partId: string;
  readonly staffId: string;
  readonly measureId: string;
  readonly voiceId: string;
  readonly event: ScoreEvent;
  readonly index?: number;
}

export interface DeleteEventCommand {
  readonly type: "delete-event";
  readonly eventId: string;
}

export interface ReplaceEventCommand {
  readonly type: "replace-event";
  readonly eventId: string;
  readonly event: ScoreEvent;
}

export type ScoreCommand = InsertEventCommand | DeleteEventCommand | ReplaceEventCommand;

export interface CommandResult {
  readonly document: ScoreDocument;
  readonly applied: boolean;
  readonly diagnostics: readonly Diagnostic[];
}

export function applyCommand(document: ScoreDocument, command: ScoreCommand): CommandResult {
  switch (command.type) {
    case "insert-event":
      return insertEvent(document, command);
    case "delete-event":
      return deleteEvent(document, command);
    case "replace-event":
      return replaceEvent(document, command);
  }
}

function insertEvent(document: ScoreDocument, command: InsertEventCommand): CommandResult {
  const target = findVoice(document, command.partId, command.staffId, command.measureId, command.voiceId);
  if (target === null) return failure(document, "COMMAND_TARGET_NOT_FOUND", "Insert target voice was not found");
  if (findEvent(document, command.event.id) !== null) return failure(document, "COMMAND_ID_CONFLICT", `Event id already exists: ${command.event.id}`);
  const index = command.index ?? target.voice.events.length;
  if (!Number.isInteger(index) || index < 0 || index > target.voice.events.length) {
    return failure(document, "COMMAND_INVALID_INDEX", `Insert index is outside voice ${command.voiceId}`);
  }
  const events = [...target.voice.events];
  events.splice(index, 0, command.event);
  const candidate = replaceVoice(document, target, { ...target.voice, events });
  return commitIfValid(document, candidate);
}

function deleteEvent(document: ScoreDocument, command: DeleteEventCommand): CommandResult {
  const target = findEvent(document, command.eventId);
  if (target === null) return failure(document, "COMMAND_TARGET_NOT_FOUND", `Event was not found: ${command.eventId}`);
  const events = target.voice.events.filter((event) => event.id !== command.eventId);
  const candidate = replaceVoice(document, target, { ...target.voice, events });
  return commitIfValid(document, candidate);
}

function replaceEvent(document: ScoreDocument, command: ReplaceEventCommand): CommandResult {
  const target = findEvent(document, command.eventId);
  if (target === null) return failure(document, "COMMAND_TARGET_NOT_FOUND", `Event was not found: ${command.eventId}`);
  if (command.event.id !== command.eventId) return failure(document, "COMMAND_ID_CONFLICT", "Replacement event must keep the target id");
  const events = target.voice.events.map((event) => event.id === command.eventId ? command.event : event);
  const candidate = replaceVoice(document, target, { ...target.voice, events });
  return commitIfValid(document, candidate);
}

function commitIfValid(original: ScoreDocument, candidate: ScoreDocument): CommandResult {
  const diagnostics = validateScore(candidate);
  if (diagnostics.some((diagnostic) => diagnostic.severity === "error")) {
    return { document: original, applied: false, diagnostics };
  }
  return { document: candidate, applied: true, diagnostics };
}

function failure(document: ScoreDocument, code: string, message: string): CommandResult {
  return {
    document,
    applied: false,
    diagnostics: [{ severity: "error", code, message }],
  };
}

interface VoiceTarget {
  readonly part: Part;
  readonly staff: Staff;
  readonly measure: Measure;
  readonly voice: Voice;
}

function findVoice(document: ScoreDocument, partId: string, staffId: string, measureId: string, voiceId: string): VoiceTarget | null {
  for (const part of document.parts) {
    if (part.id !== partId) continue;
    for (const staff of part.staves) {
      if (staff.id !== staffId) continue;
      for (const measure of staff.measures) {
        if (measure.id !== measureId) continue;
        const voice = measure.voices.find((candidate) => candidate.id === voiceId);
        if (voice !== undefined) return { part, staff, measure, voice };
      }
    }
  }
  return null;
}

function findEvent(document: ScoreDocument, eventId: string): VoiceTarget | null {
  for (const part of document.parts) {
    for (const staff of part.staves) {
      for (const measure of staff.measures) {
        if (measure.voices.some((voice) => voice.events.some((event) => event.id === eventId))) {
          const voice = measure.voices.find((candidate) => candidate.events.some((event) => event.id === eventId));
          if (voice !== undefined) return { part, staff, measure, voice };
        }
      }
    }
  }
  return null;
}

function replaceVoice(document: ScoreDocument, target: VoiceTarget, voice: Voice): ScoreDocument {
  return {
    ...document,
    parts: document.parts.map((part) => part.id !== target.part.id ? part : {
      ...part,
      staves: part.staves.map((staff) => staff.id !== target.staff.id ? staff : {
        ...staff,
        measures: staff.measures.map((measure) => measure.id !== target.measure.id ? measure : {
          ...measure,
          voices: measure.voices.map((candidate) => candidate.id === target.voice.id ? voice : candidate),
        }),
      }),
    }),
  };
}
