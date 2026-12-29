import {
  buildPlaybackTimeline,
  drumKeyForPitch,
  GM_PROGRAM_NAMES,
  percussionKeyForNote,
  type ChordEvent,
  type NoteEvent,
  type Part,
  type PlaybackNote,
  type PlaybackTechniqueEvent,
  type PlaybackTimeline,
  type ScoreDocument,
  type ScoreEvent,
} from "m-sharing-notation-engine";

export const SOUND_ENGINE_VERSION = "0.2.0" as const;
export const SOUND_ENGINE_MANIFEST_URL = new URL("../../Sound/Sound Engine/assets/soundfonts/manifest.json", import.meta.url).href;

export type SoundFontModelId = string;

export interface SoundFontModel {
  readonly id: SoundFontModelId;
  readonly displayName: string;
  readonly format: "sf2" | "sf3";
  readonly path: string;
  readonly bytes: number;
  readonly sha256: string;
  readonly licenseId: string;
  readonly sourceUrl: string;
  readonly contentType?: string;
}

export interface SoundFontManifest {
  readonly version: 1;
  readonly models: readonly SoundFontModel[];
}

export const SOUND_FONT_MODELS: Readonly<Record<SoundFontModelId, SoundFontModel>> = {
  "muse-score-general": {
    id: "muse-score-general",
    displayName: "MuseScore General SF2",
    format: "sf2",
    path: "../../Sound/Sound Engine/assets/soundfonts/MuseScore_General/MuseScore_General.sf2",
    bytes: 215614036,
    sha256: "ee51d2c4b1525e70f19a45909c4fd7a2e26d91d115fa89dbf5a6bc413d8b9bf3",
    licenseId: "MIT",
    sourceUrl: "https://download.musescore.com/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf2",
    contentType: "audio/x-soundfont",
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requiredString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.length === 0) throw new Error(`SOUNDFONT_MANIFEST_INVALID: ${field} must be a non-empty string`);
  return value;
}

function requiredPositiveInteger(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`SOUNDFONT_MANIFEST_INVALID: ${field} must be a positive integer`);
  }
  return value;
}

function parseSoundFontModel(value: unknown, index: number): SoundFontModel {
  if (!isRecord(value)) throw new Error(`SOUNDFONT_MANIFEST_INVALID: models[${index}] must be an object`);
  const id = requiredString(value.id, `models[${index}].id`);
  const format = value.format;
  if (format !== "sf2" && format !== "sf3") throw new Error(`SOUNDFONT_MANIFEST_INVALID: models[${index}].format must be sf2 or sf3`);
  const path = requiredString(value.path, `models[${index}].path`);
  if (path.startsWith("/") || path.includes("\\") || path.split("/").some((part) => part === "")) {
    throw new Error(`SOUNDFONT_MANIFEST_INVALID: models[${index}].path must be a safe relative path`);
  }
  const sha256 = requiredString(value.sha256, `models[${index}].sha256`);
  if (!/^[0-9a-f]{64}$/i.test(sha256)) throw new Error(`SOUNDFONT_MANIFEST_INVALID: models[${index}].sha256 must be 64 hex characters`);
  const contentType = value.contentType === undefined ? undefined : requiredString(value.contentType, `models[${index}].contentType`);
  return {
    id,
    displayName: requiredString(value.displayName, `models[${index}].displayName`),
    format,
    path,
    bytes: requiredPositiveInteger(value.bytes, `models[${index}].bytes`),
    sha256: sha256.toLowerCase(),
    licenseId: requiredString(value.licenseId, `models[${index}].licenseId`),
    sourceUrl: requiredString(value.sourceUrl, `models[${index}].sourceUrl`),
    ...(contentType === undefined ? {} : { contentType }),
  };
}

export function parseSoundFontManifest(value: unknown): SoundFontManifest {
  if (!isRecord(value)) throw new Error("SOUNDFONT_MANIFEST_INVALID: manifest must be an object");
  if (value.version !== 1) throw new Error("SOUNDFONT_MANIFEST_INVALID: version must be 1");
  if (!Array.isArray(value.models)) throw new Error("SOUNDFONT_MANIFEST_INVALID: models must be an array");
  const models = value.models.map((model, index) => parseSoundFontModel(model, index));
  const ids = new Set<string>();
  for (const model of models) {
    if (ids.has(model.id)) throw new Error(`SOUNDFONT_MANIFEST_INVALID: duplicate model id ${model.id}`);
    ids.add(model.id);
  }
  return { version: 1, models };
}

export function soundFontModelsFromManifest(manifest: SoundFontManifest): Readonly<Record<SoundFontModelId, SoundFontModel>> {
  return Object.fromEntries(manifest.models.map((model) => [model.id, model]));
}

export async function loadSoundFontManifest(url: string = SOUND_ENGINE_MANIFEST_URL, fetchImpl?: typeof fetch): Promise<SoundFontManifest> {
  const request = fetchImpl ?? ((...args) => fetch(...args));
  const response = await request(url);
  if (!response.ok) throw new Error(`SOUNDFONT_MANIFEST_FETCH_FAILED: ${response.status} ${response.statusText}`);
  return parseSoundFontManifest(await response.json());
}

export function soundFontUrl(
  model: SoundFontModelId,
  models: Readonly<Record<SoundFontModelId, SoundFontModel>> = SOUND_FONT_MODELS,
  baseUrl?: string,
): string {
  const entry = models[model];
  if (entry === undefined) throw new Error(`SOUNDFONT_MODEL_UNKNOWN: ${model}`);
  return new URL(entry.path, baseUrl ?? import.meta.url).href;
}

export interface SoundFontLoadProgress {
  readonly loadedBytes: number;
  readonly totalBytes: number;
}

export type SoundFontProgressCallback = (progress: SoundFontLoadProgress) => void;

export interface SoundFontLoader {
  load(model: SoundFontModelId, signal?: AbortSignal, onProgress?: SoundFontProgressCallback): Promise<ArrayBuffer>;
}

async function sha256Hex(bytes: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export class RepoSoundFontLoader implements SoundFontLoader {
  private readonly fetchImpl: typeof fetch;
  private readonly models: Readonly<Record<SoundFontModelId, SoundFontModel>>;
  private readonly urlFor: (model: SoundFontModelId) => string;

  constructor(
    fetchImpl?: typeof fetch,
    models: Readonly<Record<SoundFontModelId, SoundFontModel>> = SOUND_FONT_MODELS,
    urlFor?: (model: SoundFontModelId) => string,
  ) {
    this.fetchImpl = fetchImpl ?? ((...args) => fetch(...args));
    this.models = models;
    this.urlFor = urlFor ?? ((model) => soundFontUrl(model, models));
  }

  async load(model: SoundFontModelId, signal?: AbortSignal, onProgress?: SoundFontProgressCallback): Promise<ArrayBuffer> {
    const entry = this.models[model];
    if (entry === undefined) throw new Error(`SOUNDFONT_MODEL_UNKNOWN: ${model}`);
    const response = await this.fetchImpl(this.urlFor(model), signal === undefined ? {} : { signal });
    if (!response.ok) throw new Error(`SOUNDFONT_FETCH_FAILED: ${response.status} ${response.statusText}`);
    const totalBytes = Number(response.headers?.get("content-length") ?? entry.bytes);
    let bytes: ArrayBuffer;
    if (response.body === null || response.body === undefined) {
      bytes = await response.arrayBuffer();
      onProgress?.({ loadedBytes: bytes.byteLength, totalBytes });
    } else {
      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let loadedBytes = 0;
      try {
        while (true) {
          const next = await reader.read();
          if (next.done) break;
          if (next.value !== undefined) {
            chunks.push(next.value);
            loadedBytes += next.value.byteLength;
            onProgress?.({ loadedBytes, totalBytes });
          }
        }
      } finally {
        reader.releaseLock();
      }
      const merged = new Uint8Array(loadedBytes);
      let offset = 0;
      for (const chunk of chunks) {
        merged.set(chunk, offset);
        offset += chunk.byteLength;
      }
      bytes = merged.buffer;
    }
    if (bytes.byteLength !== entry.bytes) throw new Error(`SOUNDFONT_SIZE_MISMATCH: expected ${entry.bytes}, received ${bytes.byteLength}`);
    const actualSha256 = await sha256Hex(bytes);
    if (actualSha256 !== entry.sha256) throw new Error(`SOUNDFONT_HASH_MISMATCH: expected ${entry.sha256}, received ${actualSha256}`);
    return bytes;
  }
}

export type PlaybackDiagnosticCode =
  | "MISSING_EVENT_ONSET"
  | "UNSUPPORTED_NAVIGATION"
  | "INVALID_TEMPO"
  | "UNSUPPORTED_GRACE_NOTES"
  | "UNSUPPORTED_UNPITCHED_EVENT"
  | "UNSUPPORTED_PERCUSSION_MAPPING"
  | "UNSUPPORTED_DYNAMIC"
  | "NOTATION_TIMELINE";

export interface PlaybackDiagnostic {
  readonly severity: "warning" | "error";
  readonly code: PlaybackDiagnosticCode;
  readonly message: string;
  readonly partId?: string;
  readonly eventId?: string;
}

export interface PlaybackEvent {
  readonly type: "note-on" | "note-off" | "controller-change" | "pitch-bend";
  readonly partId: string;
  readonly eventId: string;
  readonly channel: number;
  readonly program: number;
  readonly bank?: number;
  readonly midiNote: number;
  readonly timeSeconds: number;
  readonly durationSeconds: number;
  readonly velocity: number;
  readonly controller?: number;
  readonly value?: number;
  readonly volume?: number;
  readonly pan?: number;
}

export interface PlaybackBuildResult {
  readonly events: readonly PlaybackEvent[];
  readonly diagnostics: readonly PlaybackDiagnostic[];
}

export interface PlaybackOptions {
  readonly defaultTempoBpm?: number;
  readonly velocity?: number;
  readonly concertPitch?: boolean;
  readonly swing?: { readonly ratio?: number; readonly unit?: 8 | 16 };
  readonly startDelaySeconds?: number;
}

const DEFAULT_TEMPO_BPM = 120;
const DEFAULT_VELOCITY = 0.8;
const ARPEGGIO_STEP_SECONDS = 0.04;
const MAX_TREMOLO_ATTACKS = 128;
const PROGRAM_BY_NAME: ReadonlyArray<readonly [string, number]> = [
  ["piano", 0], ["electric piano", 4], ["harpsichord", 6], ["organ", 16],
  ["distortion guitar", 30], ["overdriven guitar", 29], ["guitar harmonics", 31], ["muted guitar", 28],
  ["electric guitar", 27], ["acoustic guitar", 24], ["guitar", 24],
  ["bass", 32], ["violin", 40], ["viola", 41], ["cello", 42], ["contrabass", 43],
  ["strings", 48], ["choir", 52], ["voice", 53], ["trumpet", 56], ["trombone", 57], ["tuba", 58],
  ["horn", 60], ["sax", 65], ["oboe", 68], ["bassoon", 70], ["clarinet", 71], ["flute", 73],
  ["recorder", 74], ["pan flute", 75], ["synth", 80],
];
const PROGRAM_BY_FAMILY: Readonly<Record<string, number>> = {
  keyboard: 0,
  string: 48,
  strings: 48,
  ensemble: 48,
  plucked: 24,
  woodwind: 72,
  brass: 56,
  voice: 52,
  synth: 80,
  world: 104,
  effect: 120,
  percussion: 0,
  other: 0,
};
const VELOCITY_BY_DYNAMIC: Readonly<Record<string, number>> = {
  pppp: 0.18,
  ppp: 0.24,
  pp: 0.32,
  p: 0.42,
  mp: 0.55,
  mf: 0.68,
  f: 0.8,
  ff: 0.9,
  fff: 0.97,
  ffff: 1,
  sf: 0.88,
  sfp: 0.82,
  sfpp: 0.76,
  fp: 0.76,
  rf: 0.82,
  rfz: 0.88,
  sfz: 0.92,
  sffz: 0.96,
  fz: 0.9,
  n: 0.68,
  pf: 0.72,
};

function rationalToNumber(value: any): number {
  return value.numerator / value.denominator;
}

function pitchToMidi(pitch: { step: string; alter: number; octave: number }, transposition: number): number {
  const semitones: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  return 12 * (pitch.octave + 1) + (semitones[pitch.step] ?? 0) + pitch.alter + transposition;
}

function eventPitches(event: any): readonly NoteEvent["pitch"][] {
  if (event.kind === "note") return [event.pitch];
  if (event.kind === "chord") return event.pitches;
  return [];
}

const PERCUSSION_MIDI_ALIASES: ReadonlyArray<readonly [string, number]> = [
  ["acoustic bass drum", 35],
  ["bass drum 1", 36],
  ["bass drum", 36],
  ["kick drum", 36],
  ["kick", 36],
  ["side stick", 37],
  ["rim shot", 37],
  ["acoustic snare", 38],
  ["snare drum", 38],
  ["snare", 38],
  ["side drum", 38],
  ["hand clap", 39],
  ["electric snare", 40],
  ["low floor tom", 41],
  ["closed hi hat", 42],
  ["closed hihat", 42],
  ["hi hat", 42],
  ["high floor tom", 43],
  ["pedal hi hat", 44],
  ["pedal hihat", 44],
  ["low tom", 45],
  ["open hi hat", 46],
  ["open hihat", 46],
  ["low mid tom", 47],
  ["hi mid tom", 48],
  ["high mid tom", 48],
  ["crash cymbal 1", 49],
  ["crash cymbal", 49],
  ["crash", 49],
  ["high tom", 50],
  ["ride cymbal 1", 51],
  ["ride cymbal", 51],
  ["ride", 51],
  ["chinese cymbal", 52],
  ["china cymbal", 52],
  ["ride bell", 53],
  ["tambourine", 54],
  ["splash cymbal", 55],
  ["cowbell", 56],
  ["crash cymbal 2", 57],
  ["vibraslap", 58],
  ["ride cymbal 2", 59],
  ["hi bongo", 60],
  ["low bongo", 61],
  ["mute hi conga", 62],
  ["open hi conga", 63],
  ["low conga", 64],
  ["high timbale", 65],
  ["low timbale", 66],
  ["high agogo", 67],
  ["low agogo", 68],
  ["cabasa", 69],
  ["maracas", 70],
  ["short whistle", 71],
  ["long whistle", 72],
  ["short guiro", 73],
  ["long guiro", 74],
  ["claves", 75],
  ["hi wood block", 76],
  ["high wood block", 76],
  ["low wood block", 77],
  ["mute cuica", 78],
  ["open cuica", 79],
  ["mute triangle", 80],
  ["open triangle", 81],
  ["triangle", 81],
 ];
const PERCUSSION_MIDI_BY_NAME = [...PERCUSSION_MIDI_ALIASES].sort((left, right) => right[0].length - left[0].length);

function percussionMidiNote(event: any, part: any, index = 0): number | undefined {
  const declaration = part.instrumentDeclarations?.find((item: any) => item.id === event.instrumentId);
  const name = declaration?.name?.toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  if (name !== undefined) {
    const match = PERCUSSION_MIDI_BY_NAME.find(([alias]) => name.includes(alias));
    if (match !== undefined) return match[1];
  }
  const pitch = event.kind === "chord" ? event.pitches?.[index] : event.pitch;
  const soundingPitch = event.kind === "chord" ? event.pitchSounding?.[index] : event.soundingPitch;
  const notehead = event.kind === "chord" ? event.pitchNoteheads?.[index] ?? event.notehead : event.notehead;
  if (pitch !== undefined) {
    const resolution = percussionKeyForNote({
      pitch,
      ...(soundingPitch === undefined ? {} : { soundingPitch }),
      ...(notehead === undefined ? {} : { notehead }),
      ...(event.stem === undefined ? {} : { stem: event.stem }),
    });
    if (resolution !== undefined) return resolution.key;
  }
  if (event.displayStep !== undefined && event.displayOctave !== undefined) {
    return drumKeyForPitch({ step: event.displayStep, octave: event.displayOctave }, event.notehead, event.stem);
  }
  return undefined;
}

function eventTies(event: any, index: number): { tieStart?: boolean; tieStop?: boolean } {
  if (event.kind === "note") {
    const ties: { tieStart?: boolean; tieStop?: boolean } = {};
    if (event.tieStart !== undefined) ties.tieStart = event.tieStart;
    if (event.tieStop !== undefined) ties.tieStop = event.tieStop;
    return ties;
  }
  if (event.kind === "chord") return event.pitchTies?.[index] ?? {};
  return {};
}

function instrumentFor(score: ScoreDocument, part: Part): (ScoreDocument["instruments"][number] & { family?: string }) | undefined {
  return score.instruments?.find((instrument) => instrument.id === part.instrumentId)
    ?? (part as Part & { instrument?: ScoreDocument["instruments"][number] & { family?: string } }).instrument;
}

function programFor(instrument: (ScoreDocument["instruments"][number] & { family?: string }) | undefined): number {
  if (instrument?.percussion === true) return 0;
  if (instrument?.midiProgram !== undefined) return instrument.midiProgram;
  const name = instrument?.name.toLowerCase().trim() ?? "";
  const exact = GM_PROGRAM_NAMES.findIndex((programName) => programName.toLowerCase() === name);
  if (exact >= 0) return exact;
  for (const [alias, program] of PROGRAM_BY_NAME) {
    if (name.includes(alias)) return program;
  }
  const partial = GM_PROGRAM_NAMES.findIndex((programName) => name.length > 2 && programName.toLowerCase().includes(name));
  if (partial >= 0) return partial;
  return PROGRAM_BY_FAMILY[instrument?.family ?? "other"] ?? 0;
}

function channelRouting(score: ScoreDocument): Map<string, number> {
  const routing = new Map<string, number>();
  const melodic = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15] as const;
  const used = new Map<number, string>();
  for (const part of score.parts) {
    const instrument = instrumentFor(score, part);
    if (instrument?.percussion === true || (instrument as { family?: string } | undefined)?.family === "percussion") {
      routing.set(part.id, 9);
      continue;
    }
    const signature = `${programFor(instrument)}:${instrument?.midiBank ?? -1}`;
    const preferred = instrument?.midiChannel;
    if (preferred !== undefined && preferred >= 0 && preferred <= 15 && preferred !== 9) {
      const existing = used.get(preferred);
      if (existing === undefined || existing === signature) {
        used.set(preferred, existing ?? signature);
        routing.set(part.id, preferred);
        continue;
      }
    }
    const free = melodic.find((candidate) => !used.has(candidate));
    const channel = free ?? melodic[used.size % melodic.length]!;
    used.set(channel, signature);
    routing.set(part.id, channel);
  }
  return routing;
}

function articulationPlayback(articulations: readonly string[] | undefined, durationSeconds: number, velocity: number): { durationSeconds: number; velocity: number } {
  let duration = durationSeconds;
  let level = velocity;
  for (const articulation of articulations ?? []) {
    const normalized = articulation.toLowerCase();
    if (normalized.includes("staccatissimo")) duration *= 0.35;
    else if (normalized.includes("staccato")) duration *= 0.5;
    else if (normalized.includes("marcato") || normalized.includes("strong-accent")) { duration *= 0.9; level = Math.min(1, level * 1.2); }
    else if (normalized.includes("accent")) level = Math.min(1, level * 1.15);
    else if (normalized.includes("tenuto")) duration *= 1;
  }
  return { durationSeconds: duration, velocity: level };
}

function eventDurationWholeNotes(event: any): number {
  const tuplet = event.tuplet;
  return (event.duration.numerator / event.duration.denominator) * (tuplet?.normal ?? 1) / (tuplet?.actual ?? 1);
}

function measureSecondsPerWholeNote(measure: any, options: PlaybackOptions, diagnostics: PlaybackDiagnostic[], partId: string): number {
  const tempo = measure.tempo;
  const bpm = tempo?.beatsPerMinute ?? options.defaultTempoBpm ?? DEFAULT_TEMPO_BPM;
  const beatUnit = tempo?.beatUnit ?? 4;
  if (!Number.isFinite(bpm) || bpm <= 0 || !Number.isInteger(beatUnit) || beatUnit <= 0) {
    diagnostics.push({ severity: "error", code: "INVALID_TEMPO", message: `Invalid tempo in part ${partId}` , partId });
    return 60 / DEFAULT_TEMPO_BPM * 4;
  }
  return (60 / bpm) * beatUnit;
}

type PlaybackMeasure = ScoreDocument["parts"][number]["staves"][number]["measures"][number];

function endingNumbers(value: string): Set<number> {
  const result = new Set<number>();
  for (const token of value.split(",")) {
    const trimmed = token.trim();
    const range = /^(\d+)\s*-\s*(\d+)$/.exec(trimmed);
    if (range !== null) {
      const start = Number(range[1]);
      const end = Number(range[2]);
      for (let number = Math.min(start, end); number <= Math.max(start, end); number += 1) result.add(number);
    } else if (/^\d+$/.test(trimmed)) {
      result.add(Number(trimmed));
    }
  }
  return result;
}

/** Materialize the common forward/backward repeat and first/second ending subset. */
function traverseMeasures(measures: readonly any[], diagnostics: PlaybackDiagnostic[], partId: string): readonly any[] {
  const output: PlaybackMeasure[] = [];
  let index = 0;
  const repeatStack: { start: number; count: number; times: number; pass: number }[] = [];
  let skipForwardAt = -1;
  let skipEnding = false;
  let navigationReturn = false;
  const takenNavigation = new Set<string>();
  const hasReturnNavigation = measures.some((candidate) => (candidate.navigation ?? []).some((control: any) => control.kind === "da-capo" || control.kind === "dal-segno"));
  let guard = 0;
  while (index < measures.length && guard < Math.max(1, measures.length * 16)) {
    guard += 1;
    const measure = measures[index]!;
    const leftOrMiddle = (measure.barlines ?? []).filter((barline: any) => barline.location !== "right");
    for (const barline of leftOrMiddle) {
      if (barline.repeat?.direction === "forward") {
        if (skipForwardAt === index) skipForwardAt = -1;
        else repeatStack.push({ start: Math.min(index + (barline.location === "left" ? 0 : 1), measures.length), count: 0, times: 2, pass: 1 });
      }
      const pass = repeatStack[repeatStack.length - 1]?.pass ?? 1;
      if (barline.ending?.type === "start" && !endingNumbers(barline.ending.number).has(pass)) skipEnding = true;
    }
    if (!skipEnding) output.push(measure);
    const rightOrMiddle = (measure.barlines ?? []).filter((barline: any) => barline.location !== "left");
    let jumped = false;
    for (const barline of rightOrMiddle) {
      if (barline.ending?.type === "stop" || barline.ending?.type === "discontinue") skipEnding = false;
      if (barline.repeat?.direction === "backward") {
        let frame = repeatStack[repeatStack.length - 1];
        if (frame === undefined) {
          frame = { start: 0, count: 0, times: 2, pass: 1 };
          repeatStack.push(frame);
        }
        const times = barline.repeat.times ?? frame.times;
        const boundedTimes = Number.isInteger(times) && times >= 2 ? times : 2;
        frame.times = boundedTimes;
        if (frame.count < boundedTimes - 1) {
          frame.count += 1;
          frame.pass += 1;
          skipForwardAt = frame.start;
          index = frame.start;
          jumped = true;
          break;
        }
        repeatStack.pop();
      }
    }
    if (jumped) continue;
    const navigation = measure.navigation?.[0];
    if (navigation !== undefined) {
      if (navigation.kind === "fine" && (!hasReturnNavigation || navigationReturn)) break;
      if (navigation.kind === "da-capo" || navigation.kind === "dal-segno") {
        const key = `${measure.id}:${navigation.kind}`;
        if (!takenNavigation.has(key)) {
          const target = navigation.kind === "da-capo" ? 0 : navigation.targetId === undefined ? -1 : measures.findIndex((candidate) => candidate.id === navigation.targetId);
          if (target === -1) {
            diagnostics.push({ severity: "warning", code: "UNSUPPORTED_NAVIGATION", message: `Navigation target ${navigation.targetId ?? "(missing)"} on measure ${measure.number} does not name a measure`, partId });
          } else {
            takenNavigation.add(key);
            navigationReturn = true;
            index = target;
            continue;
          }
        }
      } else if (navigation.kind === "to-coda" && navigationReturn) {
        const key = `${measure.id}:to-coda`;
        if (!takenNavigation.has(key)) {
          const target = navigation.targetId === undefined ? -1 : measures.findIndex((candidate) => candidate.id === navigation.targetId);
          if (target === -1) {
            diagnostics.push({ severity: "warning", code: "UNSUPPORTED_NAVIGATION", message: `Navigation target ${navigation.targetId ?? "(missing)"} on measure ${measure.number} does not name a measure`, partId });
          } else {
            takenNavigation.add(key);
            index = target;
            continue;
          }
        }
      }
    }
    index += 1;
  }
  return output;
}

function dynamicVelocity(value: string | undefined, fallback: number, diagnostics: PlaybackDiagnostic[], partId: string): number {
  if (value === undefined) return fallback;
  const normalized = value.trim().toLowerCase();
  const velocity = VELOCITY_BY_DYNAMIC[normalized];
  if (velocity !== undefined) return velocity;
  diagnostics.push({ severity: "warning", code: "UNSUPPORTED_DYNAMIC", message: `Dynamic ${value} has no deterministic velocity mapping`, partId });
  return fallback;
}

function isModernScore(score: ScoreDocument): boolean {
  const measure = (score.parts[0]?.staves[0]?.measures[0]) as unknown as { attributes?: unknown; voices?: { events?: { position?: unknown }[] }[] } | undefined;
  return measure?.attributes !== undefined || measure?.voices?.[0]?.events?.[0]?.position !== undefined;
}

function secondsAtTick(timeline: PlaybackTimeline): (tick: number) => number {
  const tempos = [...timeline.tempoEvents].sort((left, right) => left.tick - right.tick);
  return (tick: number): number => {
    let lastTick = 0;
    let microsecondsPerQuarter = 500_000;
    let seconds = 0;
    for (const tempo of tempos) {
      if (tempo.tick > tick) break;
      seconds += ((tempo.tick - lastTick) * microsecondsPerQuarter) / 1_000_000 / timeline.ticksPerQuarter;
      lastTick = tempo.tick;
      microsecondsPerQuarter = tempo.microsecondsPerQuarter;
    }
    return seconds + ((tick - lastTick) * microsecondsPerQuarter) / 1_000_000 / timeline.ticksPerQuarter;
  };
}

function sourceEvent(score: ScoreDocument, sourceId: string): ScoreEvent | undefined {
  const baseId = sourceId.replace(/-tone-\d+$/, "");
  for (const part of score.parts) {
    for (const staff of part.staves) {
      for (const measure of staff.measures) {
        for (const voice of measure.voices) {
          const event = voice.events.find((candidate) => candidate.id === baseId);
          if (event !== undefined) return event;
        }
      }
    }
  }
  return undefined;
}

interface HairpinSpan {
  readonly startTick: number;
  readonly endTick: number;
  readonly from: number;
  readonly to: number;
}

function fractionTicks(position: any, ticksPerQuarter: number): number {
  return (position.numerator / position.denominator) * 4 * ticksPerQuarter;
}

function hairpinSpans(score: ScoreDocument, timeline: PlaybackTimeline, dynamicByMeasure: ReadonlyMap<string, number>): ReadonlyMap<string, readonly HairpinSpan[]> {
  const measureStart = new Map<number, number>();
  for (const measure of timeline.measures) {
    if (!measureStart.has(measure.index)) measureStart.set(measure.index, measure.startTick);
  }
  const result = new Map<string, HairpinSpan[]>();
  for (const part of score.parts) {
    const staff = part.staves[0];
    if (staff === undefined) continue;
    const spans: HairpinSpan[] = [];
    let active: { startTick: number; from: number; kind: string } | undefined;
    for (const [index, measure] of staff.measures.entries()) {
      const startTick = measureStart.get(index) ?? 0;
      const directions = [...(measure.directions ?? [])].sort((left, right) => left.position.numerator * right.position.denominator - right.position.numerator * left.position.denominator);
      for (const direction of directions) {
        if (direction.kind !== "hairpin") continue;
        const tick = startTick + fractionTicks(direction.position, timeline.ticksPerQuarter);
        if (direction.value === "stop" && active !== undefined) {
          const measured = dynamicByMeasure.get(`${part.id}:${index}`);
          const fallback = active.kind === "diminuendo" ? 0.25 : 0.95;
          const to = measured !== undefined && measured !== active.from ? measured : fallback;
          spans.push({ startTick: active.startTick, endTick: tick, from: active.from, to });
          active = undefined;
        } else if (direction.value === "crescendo" || direction.value === "diminuendo") {
          active = { startTick: tick, from: dynamicByMeasure.get(`${part.id}:${index}`) ?? 0.68, kind: direction.value };
        }
      }
    }
    if (active !== undefined) {
      const fallback = active.kind === "diminuendo" ? 0.25 : 0.95;
      spans.push({ startTick: active.startTick, endTick: timeline.durationTicks, from: active.from, to: fallback });
    }
    result.set(part.id, spans);
  }
  return result;
}

function hairpinVelocity(spans: readonly HairpinSpan[] | undefined, tick: number, fallback: number): number {
  if (spans === undefined) return fallback;
  for (const span of spans) {
    if (tick < span.startTick || tick > span.endTick || span.endTick <= span.startTick) continue;
    const progress = (tick - span.startTick) / (span.endTick - span.startTick);
    return span.from + (span.to - span.from) * progress;
  }
  return fallback;
}

function buildPlaybackEventsFromTimeline(score: ScoreDocument, options: PlaybackOptions): PlaybackBuildResult {
  const timeline = buildPlaybackTimeline(score, { ...(options.swing === undefined ? {} : { swing: options.swing }) });
  const atTick = secondsAtTick(timeline);
  const diagnostics: PlaybackDiagnostic[] = timeline.diagnostics.map((diagnostic) => ({
    severity: diagnostic.severity === "error" ? "error" : "warning",
    code: "NOTATION_TIMELINE",
    message: `${diagnostic.code}: ${diagnostic.message}`,
  }));
  const partById = new Map(score.parts.map((part) => [part.id, part]));
  const channelByPart = channelRouting(score);
  const dynamicByMeasure = new Map<string, number>();
  for (const part of score.parts) {
    let velocity = options.velocity ?? DEFAULT_VELOCITY;
    for (const staff of part.staves) {
      for (const [index, measure] of staff.measures.entries()) {
        for (const direction of measure.directions ?? []) {
          if (direction.kind === "dynamic") velocity = dynamicVelocity(direction.value, velocity, diagnostics, part.id);
        }
        dynamicByMeasure.set(`${part.id}:${index}`, velocity);
      }
    }
  }
  const spansByPart = hairpinSpans(score, timeline, dynamicByMeasure);
  const notesBySourceEvent = new Map<string, PlaybackNote[]>();
  for (const note of timeline.notes) {
    const baseId = note.sourceId.replace(/-tone-\d+$/, "");
    const notes = notesBySourceEvent.get(baseId) ?? [];
    notes.push(note);
    notesBySourceEvent.set(baseId, notes);
  }
  const doubleTremoloPartners = new Map<string, ScoreEvent>();
  for (const part of score.parts) {
    for (const staff of part.staves) {
      for (const measure of staff.measures) {
        for (const voice of measure.voices) {
          let pending: ScoreEvent | undefined;
          const ordered = [...voice.events].sort((left, right) => left.position.numerator * right.position.denominator - right.position.numerator * left.position.denominator);
          for (const event of ordered) {
            if (!("tremolo" in event) || event.tremolo === undefined) continue;
            if (event.tremolo.type === "start") pending = event;
            else if (event.tremolo.type === "stop" && pending !== undefined) {
              doubleTremoloPartners.set(pending.id, event);
              pending = undefined;
            }
          }
        }
      }
    }
  }
  const doubleTremoloStops = new Set([...doubleTremoloPartners.values()].map((event) => event.id));
  const glissandoPartners = new Map<string, ScoreEvent>();
  for (const part of score.parts) {
    for (const staff of part.staves) {
      for (const measure of staff.measures) {
        for (const voice of measure.voices) {
          let pending: ScoreEvent | undefined;
          const ordered = [...voice.events].sort((left, right) => left.position.numerator * right.position.denominator - right.position.numerator * left.position.denominator);
          for (const event of ordered) {
            if (!("glissando" in event) || event.glissando === undefined) continue;
            if (event.glissando.type === "start") pending = event;
            else if (event.glissando.type === "stop" && pending !== undefined) {
              glissandoPartners.set(pending.id, event);
              pending = undefined;
            }
          }
        }
      }
    }
  }
  const techniquesBySource = new Map<string, PlaybackTechniqueEvent[]>();
  for (const technique of timeline.techniqueEvents ?? []) {
    const list = techniquesBySource.get(technique.sourceId) ?? [];
    list.push(technique);
    techniquesBySource.set(technique.sourceId, list);
  }
  const techniquePlayback = (sourceId: string, durationSeconds: number, velocity: number): { durationSeconds: number; velocity: number } => {
    const techniques = techniquesBySource.get(sourceId) ?? [];
    let nextDuration = durationSeconds;
    let nextVelocity = velocity;
    for (const technique of techniques) {
      if (technique.kind === "dead-note") {
        nextDuration = Math.min(nextDuration, 0.08);
        nextVelocity *= 0.45;
      } else if (technique.kind === "ghost-note") {
        nextVelocity *= 0.6;
      } else if (technique.kind === "palm-mute") {
        nextVelocity *= 0.55;
      } else if (technique.kind === "let-ring") {
        nextDuration = Math.max(nextDuration, Math.min(4, nextDuration * 1.5));
      } else if (technique.kind === "hammer-on" || technique.kind === "pull-off" || technique.kind === "slide" || technique.kind === "tap") {
        if (technique.type === "stop") nextVelocity *= 0.7;
      }
    }
    return { durationSeconds: nextDuration, velocity: Math.max(0.05, Math.min(1, nextVelocity)) };
  };
  const events: PlaybackEvent[] = [];
  for (const note of timeline.notes) {
    const part = partById.get(note.partId);
    if (part === undefined) continue;
    const instrument = instrumentFor(score, part);
    const program = programFor(instrument);
    const channel = note.percussion ? 9 : channelByPart.get(note.partId) ?? instrument?.midiChannel ?? 0;
    const bank = instrument?.midiBank;
    const volume = instrument?.midiVolume;
    const pan = instrument?.midiPan;
    const source = sourceEvent(score, note.sourceId);
    if (doubleTremoloStops.has(note.sourceId.replace(/-tone-\d+$/, ""))) continue;
    const articulations = source !== undefined && "articulations" in source ? source.articulations : undefined;
    const baseVelocity = note.velocityExplicit === true
      ? note.velocity
      : dynamicByMeasure.get(`${note.partId}:${note.measureIndex}`) ?? options.velocity ?? DEFAULT_VELOCITY;
    const velocity = hairpinVelocity(spansByPart.get(note.partId), note.startTick, baseVelocity);
    const arpeggio = source !== undefined && "arpeggio" in source ? source.arpeggio : undefined;
    const tremolo = source !== undefined && "tremolo" in source ? source.tremolo : undefined;
    const glissando = source !== undefined && "glissando" in source ? source.glissando : undefined;
    const toneIndex = Number(/-tone-(\d+)$/.exec(note.sourceId)?.[1] ?? "1") - 1;
    const toneCount = source !== undefined && "tones" in source ? source.tones.length : 1;
    const rollIndex = arpeggio?.direction === "down" ? Math.max(0, toneCount - 1 - toneIndex) : toneIndex;
    const rollOffset = arpeggio === undefined ? 0 : rollIndex * ARPEGGIO_STEP_SECONDS;
    const pushTone = (player: PlaybackNote, eventId: string, timeSeconds: number, durationSeconds: number, noteVelocity: number): void => {
      const played = techniquePlayback(player.sourceId, durationSeconds, noteVelocity);
      events.push({ type: "note-on", partId: player.partId, eventId, channel, program, ...(bank === undefined ? {} : { bank }), ...(volume === undefined ? {} : { volume }), ...(pan === undefined ? {} : { pan }), midiNote: player.midiNote, timeSeconds, durationSeconds: played.durationSeconds, velocity: played.velocity });
      events.push({ type: "note-off", partId: player.partId, eventId, channel, program, ...(bank === undefined ? {} : { bank }), midiNote: player.midiNote, timeSeconds: timeSeconds + played.durationSeconds, durationSeconds: played.durationSeconds, velocity: 0 });
    };
    if (tremolo?.type === "single") {
      const stepTicks = Math.max(1, timeline.ticksPerQuarter / 2 ** Math.max(1, tremolo.marks));
      const attacks = Math.min(MAX_TREMOLO_ATTACKS, Math.max(2, Math.ceil((note.endTick - note.startTick) / stepTicks)));
      for (let attack = 0; attack < attacks; attack += 1) {
        const onsetTick = note.startTick + attack * stepTicks;
        if (onsetTick >= note.endTick) break;
        const endTick = Math.min(note.endTick, onsetTick + stepTicks);
        const onsetSeconds = atTick(onsetTick) + (attack === 0 ? rollOffset : 0);
        const strokeVelocity = hairpinVelocity(spansByPart.get(note.partId), onsetTick, baseVelocity);
        const played = articulationPlayback(articulations, Math.max(0, (atTick(endTick) - atTick(onsetTick)) * 0.9), strokeVelocity);
        pushTone(note, `${note.sourceId}-trem-${attack}`, onsetSeconds, played.durationSeconds, played.velocity);
      }
      continue;
    }
    if (tremolo?.type === "start" && source !== undefined) {
      const partnerEvent = doubleTremoloPartners.get(source.id);
      const partnerNote = partnerEvent === undefined ? undefined : notesBySourceEvent.get(partnerEvent.id)?.[toneIndex];
      if (partnerEvent !== undefined && partnerNote !== undefined) {
        const endTick = Math.max(note.endTick, partnerNote.endTick);
        const stepTicks = Math.max(1, timeline.ticksPerQuarter / 2 ** Math.max(1, tremolo.marks));
        const attacks = Math.min(MAX_TREMOLO_ATTACKS, Math.max(2, Math.ceil((endTick - note.startTick) / stepTicks)));
        const partnerArticulations = "articulations" in partnerEvent ? partnerEvent.articulations : undefined;
        const partnerBaseVelocity = partnerNote.velocityExplicit === true
          ? partnerNote.velocity
          : dynamicByMeasure.get(`${partnerNote.partId}:${partnerNote.measureIndex}`) ?? options.velocity ?? DEFAULT_VELOCITY;
        for (let attack = 0; attack < attacks; attack += 1) {
          const onsetTick = note.startTick + attack * stepTicks;
          if (onsetTick >= endTick) break;
          const player = attack % 2 === 0 ? note : partnerNote;
          const playerArticulations = attack % 2 === 0 ? articulations : partnerArticulations;
          const playerBase = attack % 2 === 0 ? baseVelocity : partnerBaseVelocity;
          const strokeVelocity = hairpinVelocity(spansByPart.get(note.partId), onsetTick, playerBase);
          const played = articulationPlayback(playerArticulations, Math.max(0, (atTick(Math.min(endTick, onsetTick + stepTicks)) - atTick(onsetTick)) * 0.9), strokeVelocity);
          pushTone(player, `${player.sourceId}-trem-${attack}`, atTick(onsetTick), played.durationSeconds, played.velocity);
        }
        continue;
      }
    }
    const timeSeconds = atTick(note.startTick) + rollOffset;
    const played = articulationPlayback(articulations, Math.max(0, atTick(note.endTick) - timeSeconds), velocity);
    pushTone(note, note.sourceId, timeSeconds, played.durationSeconds, played.velocity);
    if (glissando?.type === "start" && source !== undefined) {
      const partnerEvent = glissandoPartners.get(source.id);
      const partnerNotes = partnerEvent === undefined ? undefined : notesBySourceEvent.get(partnerEvent.id);
      const startNotes = notesBySourceEvent.get(source.id) ?? [];
      const partnerNote = partnerNotes?.[0];
      if (partnerNotes?.length === 1 && startNotes.length === 1 && partnerNote !== undefined) {
        const interval = partnerNote.midiNote - note.midiNote;
        const endTick = Math.max(note.startTick + 1, Math.min(partnerNote.startTick, note.endTick));
        if (interval !== 0 && endTick > note.startTick) {
          const range = Math.max(1, Math.ceil(Math.abs(interval)));
          const glissBase = (eventId: string) => ({
            partId: note.partId, eventId, channel, program, ...(bank === undefined ? {} : { bank }),
            midiNote: 0, durationSeconds: 0, velocity: 0,
          });
          const pushController = (controller: number, value: number, tick = note.startTick, suffix = ""): void => {
            events.push({ ...glissBase(`${note.sourceId}-gliss-${suffix}${controller}`), type: "controller-change" as const, controller, value, timeSeconds: atTick(tick) });
          };
          pushController(101, 0);
          pushController(100, 0);
          pushController(6, range);
          pushController(38, 0);
          pushController(101, 127);
          pushController(100, 127);
          const steps = 16;
          for (let step = 1; step <= steps; step += 1) {
            const tick = note.startTick + ((endTick - note.startTick) * step) / steps;
            events.push({ ...glissBase(`${note.sourceId}-gliss-bend-${step}`), type: "pitch-bend" as const, value: (interval / range) * (step / steps), timeSeconds: atTick(tick) });
          }
          events.push({ ...glissBase(`${note.sourceId}-gliss-reset`), type: "pitch-bend" as const, value: 0, timeSeconds: atTick(endTick) });
          pushController(101, 0, endTick, "reset-");
          pushController(100, 0, endTick, "reset-");
          pushController(6, 2, endTick, "reset-");
          pushController(38, 0, endTick, "reset-");
          pushController(101, 127, endTick, "reset-");
          pushController(100, 127, endTick, "reset-");
        }
      }
    }
  }
  for (const part of score.parts) {
    const instrument = instrumentFor(score, part);
    if (instrument?.percussion === true) continue;
    const channel = channelByPart.get(part.id) ?? instrument?.midiChannel ?? 0;
    const program = programFor(instrument);
    const bank = instrument?.midiBank;
    for (const staff of part.staves) {
      for (const [index, measure] of staff.measures.entries()) {
        const timing = timeline.measures[index];
        if (timing === undefined) continue;
        for (const direction of measure.directions ?? []) {
          if (direction.kind !== "pedal" || direction.pedal === undefined || direction.pedal.type === "continue") continue;
          const tick = timing.startTick + fractionTicks(direction.position, timeline.ticksPerQuarter);
          events.push({
            type: "controller-change", partId: part.id, eventId: direction.id, channel, program,
            ...(bank === undefined ? {} : { bank }), midiNote: 0,
            timeSeconds: atTick(tick), durationSeconds: 0, velocity: 0,
            controller: 64, value: direction.pedal.type === "stop" ? 0 : 127,
          });
        }
      }
    }
  }
  for (const performance of timeline.performanceEvents ?? []) {
    const part = partById.get(performance.partId);
    if (part === undefined) continue;
    const instrument = instrumentFor(score, part);
    if (instrument?.percussion === true) continue;
    const channel = channelByPart.get(part.id) ?? instrument?.midiChannel ?? 0;
    const program = programFor(instrument);
    const bank = instrument?.midiBank;
    const base = {
      partId: part.id, eventId: performance.id, channel, program,
      ...(bank === undefined ? {} : { bank }), midiNote: 0,
      timeSeconds: atTick(performance.tick), durationSeconds: 0, velocity: 0,
    };
    if (performance.kind === "modulation") {
      events.push({ ...base, type: "controller-change", controller: 1, value: Math.round(Math.max(0, Math.min(1, performance.value)) * 127) });
    } else {
      events.push({ ...base, type: "pitch-bend", value: Math.max(-1, Math.min(1, performance.value)) });
    }
  }
  for (const technique of timeline.techniqueEvents ?? []) {
    const part = partById.get(technique.partId);
    if (part === undefined) continue;
    const instrument = instrumentFor(score, part);
    if (instrument?.percussion === true) continue;
    const channel = channelByPart.get(part.id) ?? instrument?.midiChannel ?? 0;
    const program = programFor(instrument);
    const bank = instrument?.midiBank;
    const base = {
      partId: part.id, channel, program,
      ...(bank === undefined ? {} : { bank }), midiNote: 0, durationSeconds: 0, velocity: 0,
    };
    const start = atTick(technique.tick);
    const end = atTick(technique.endTick);
    if (technique.kind === "bend" || technique.kind === "whammy-bar") {
      const value = Math.max(-1, Math.min(1, (technique.alter ?? 1) / 2));
      events.push({ ...base, type: "pitch-bend", eventId: `${technique.id}-start`, value: 0, timeSeconds: start });
      events.push({ ...base, type: "pitch-bend", eventId: `${technique.id}-peak`, value, timeSeconds: Math.min(end, start + 0.12) });
      events.push({ ...base, type: "pitch-bend", eventId: `${technique.id}-end`, value: 0, timeSeconds: end });
    } else if (technique.kind === "vibrato" && technique.type !== "stop") {
      const stop = (timeline.techniqueEvents ?? []).find((candidate) => candidate.kind === "vibrato"
        && candidate.type === "stop" && candidate.partId === technique.partId
        && (candidate.number ?? 1) === (technique.number ?? 1) && candidate.tick >= technique.tick);
      const vibratoEnd = stop === undefined ? end : atTick(stop.endTick);
      events.push({ ...base, type: "controller-change", eventId: `${technique.id}-start`, controller: 1, value: 64, timeSeconds: start });
      events.push({ ...base, type: "controller-change", eventId: `${technique.id}-end`, controller: 1, value: 0, timeSeconds: vibratoEnd });
    }
  }
  const typeRank = (event: PlaybackEvent): number => event.type === "note-off" ? 0 : event.type === "controller-change" ? 1 : event.type === "pitch-bend" ? 2 : 3;
  events.sort((left, right) => {
    const time = left.timeSeconds - right.timeSeconds;
    if (time !== 0) return time;
    const order = typeRank(left) - typeRank(right);
    return order !== 0 ? order : left.midiNote - right.midiNote;
  });
  return { events, diagnostics };
}

export function buildPlaybackEvents(score: ScoreDocument, options: PlaybackOptions = {}): PlaybackBuildResult {
  if (isModernScore(score)) return buildPlaybackEventsFromTimeline(score, options);
  return legacyBuildPlaybackEvents(score as any, options);
}

function legacyBuildPlaybackEvents(score: any, options: PlaybackOptions = {}): PlaybackBuildResult {
  const events: PlaybackEvent[] = [];
  const diagnostics: PlaybackDiagnostic[] = [];
  const channelByPart = channelRouting(score);
  for (const part of score.parts) {
    const instrument = instrumentFor(score, part);
    const legacyInstrument = (part as any).instrument;
    const isPercussion = instrument?.percussion === true || legacyInstrument?.family === "percussion";
    const channel = isPercussion ? 9 : channelByPart.get(part.id) ?? instrument?.midiChannel ?? 0;
    const program = isPercussion ? 0 : programFor(instrument);
    const bank = instrument?.midiBank;
    const volume = instrument?.midiVolume;
    const pan = instrument?.midiPan;
    const transposition = options.concertPitch === false ? 0 : legacyInstrument?.transposition?.chromaticSemitones ?? 0;
    for (const staff of part.staves) {
      let elapsedSeconds = 0;
      let currentVelocity = options.velocity ?? DEFAULT_VELOCITY;
      for (const measure of traverseMeasures(staff.measures, diagnostics, part.id)) {
        const secondsPerWhole = measureSecondsPerWholeNote(measure, options, diagnostics, part.id);
        for (const direction of measure.directions ?? []) {
          if (direction.kind === "navigation") diagnostics.push({ severity: "warning", code: "UNSUPPORTED_NAVIGATION", message: `Navigation mark ${direction.value} on measure ${measure.number} is not traversed`, partId: part.id });
          if (direction.kind === "dynamic") currentVelocity = dynamicVelocity(direction.value, currentVelocity, diagnostics, part.id);
        }
        for (const voice of measure.voices) {
          for (const event of voice.events) {
            if (event.kind === "rest") continue;
            if (event.onsetPosition === undefined) {
              diagnostics.push({ severity: "error", code: "MISSING_EVENT_ONSET", message: `Event ${event.id} has no exact onsetPosition`, partId: part.id, eventId: event.id });
              continue;
            }
            if ("graceNotes" in event && event.graceNotes?.length) diagnostics.push({ severity: "warning", code: "UNSUPPORTED_GRACE_NOTES", message: `Grace notes on ${event.id} are deferred`, partId: part.id, eventId: event.id });
            const grace = event.grace === true;
            const onsetSeconds = elapsedSeconds + rationalToNumber(event.onsetPosition) * secondsPerWhole;
            const timeSeconds = grace ? Math.max(0, onsetSeconds - 0.06) : onsetSeconds;
            const rawDurationSeconds = grace ? 0.06 : eventDurationWholeNotes(event) * secondsPerWhole;
            const articulations = "articulations" in event ? event.articulations : undefined;
            const played = articulationPlayback(articulations, rawDurationSeconds, currentVelocity);
            const durationSeconds = played.durationSeconds;
            const eventVelocity = played.velocity;
            const pitches = event.kind === "unpitched" ? [undefined] : eventPitches(event);
            for (const [index, pitch] of pitches.entries()) {
              const tie = eventTies(event, index);
              const midiNote = isPercussion || event.kind === "unpitched" ? percussionMidiNote(event, part, index) : pitchToMidi(pitch!, transposition);
              if (midiNote === undefined) {
                diagnostics.push({ severity: "warning", code: "UNSUPPORTED_PERCUSSION_MAPPING", message: `Percussion event ${event.id} has no deterministic General MIDI drum-key mapping`, partId: part.id, eventId: event.id });
                continue;
              }
              if (!tie.tieStop) events.push({ type: "note-on", partId: part.id, eventId: event.id, channel, program, ...(bank === undefined ? {} : { bank }), ...(volume === undefined ? {} : { volume }), ...(pan === undefined ? {} : { pan }), midiNote, timeSeconds, durationSeconds, velocity: eventVelocity });
              if (!tie.tieStart) events.push({ type: "note-off", partId: part.id, eventId: event.id, channel, program, ...(bank === undefined ? {} : { bank }), midiNote, timeSeconds: timeSeconds + durationSeconds, durationSeconds, velocity: 0 });
            }
          }
        }
        elapsedSeconds += (measure.meter.beats / measure.meter.beatUnit) * secondsPerWhole;
      }
    }
  }
  const typeRank = (event: PlaybackEvent): number => event.type === "note-off" ? 0 : event.type === "controller-change" ? 1 : event.type === "pitch-bend" ? 2 : 3;
  events.sort((left, right) => {
    const time = left.timeSeconds - right.timeSeconds;
    if (time !== 0) return time;
    const order = typeRank(left) - typeRank(right);
    return order !== 0 ? order : left.midiNote - right.midiNote;
  });
  return { events, diagnostics };
}

export interface SoundFontPreset {
  readonly name: string;
  readonly program: number;
  readonly bankMSB: number;
  readonly bankLSB: number;
  readonly isDrum: boolean;
}

export interface SoundBackend {
  loadSoundFont(bytes: ArrayBuffer): Promise<void>;
  listPresets?(): readonly SoundFontPreset[];
  connectOutput?(node: AudioNode): void;
  schedule(event: PlaybackEvent): void;
  stop(): void;
  unload(): void;
}

export type SoundEngineStatus = "idle" | "loading" | "ready" | "playing" | "paused" | "stopped" | "ended" | "error";

export interface SoundEngineOptions {
  readonly nowSeconds?: () => number;
  readonly onStatusChange?: (status: SoundEngineStatus) => void;
  readonly onEnded?: () => void;
}

export class SoundEngine {
  private loadedModel: SoundFontModelId | null = null;
  private playbackEvents: readonly PlaybackEvent[] = [];
  private playbackDurationSeconds = 0;
  private playbackPositionSeconds = 0;
  private playbackStartedAtSeconds = 0;
  private playbackStatus: SoundEngineStatus = "idle";
  private playbackError: Error | null = null;
  private readonly mutedParts = new Set<string>();
  private readonly soloedParts = new Set<string>();

  constructor(
    private readonly loader: SoundFontLoader,
    private readonly backend: SoundBackend,
    private readonly options: SoundEngineOptions = {},
  ) {}

  private nowSeconds(): number {
    return this.options.nowSeconds?.() ?? Date.now() / 1000;
  }

  private setStatus(status: SoundEngineStatus): void {
    if (this.playbackStatus === status) return;
    this.playbackStatus = status;
    this.options.onStatusChange?.(status);
  }

  private finishIfEnded(): void {
    if (this.playbackStatus !== "playing") return;
    if (this.nowSeconds() - this.playbackStartedAtSeconds < this.playbackDurationSeconds) return;
    this.playbackPositionSeconds = this.playbackDurationSeconds;
    this.setStatus("ended");
    this.options.onEnded?.();
  }

  private isAudible(partId: string): boolean {
    if (this.mutedParts.has(partId)) return false;
    return this.soloedParts.size === 0 || this.soloedParts.has(partId);
  }

  private reschedule(): void {
    if (this.playbackStatus !== "playing") return;
    this.backend.stop();
    this.scheduleFrom(this.positionSeconds);
    this.playbackStartedAtSeconds = this.nowSeconds() - this.playbackPositionSeconds;
  }

  setMuted(partId: string, muted: boolean): void {
    if (muted) this.mutedParts.add(partId);
    else this.mutedParts.delete(partId);
    this.reschedule();
  }

  setSoloed(partId: string, soloed: boolean): void {
    if (soloed) this.soloedParts.add(partId);
    else this.soloedParts.delete(partId);
    this.reschedule();
  }

  clearMixer(): void {
    this.mutedParts.clear();
    this.soloedParts.clear();
    this.reschedule();
  }

  isMuted(partId: string): boolean { return this.mutedParts.has(partId); }
  isSoloed(partId: string): boolean { return this.soloedParts.has(partId); }

  private scheduleFrom(positionSeconds: number, delaySeconds = 0): void {
    const activeControllers = new Map<string, PlaybackEvent>();
    for (const event of this.playbackEvents) {
      if (!this.isAudible(event.partId)) continue;
      if ((event.type !== "controller-change" && event.type !== "pitch-bend") || event.timeSeconds >= positionSeconds) continue;
      const key = event.type === "pitch-bend" ? `${event.partId}:${event.channel}:bend` : `${event.partId}:${event.channel}:${event.controller}`;
      activeControllers.set(key, event);
    }
    for (const event of activeControllers.values()) {
      this.backend.schedule({ ...event, timeSeconds: delaySeconds });
    }
    for (const event of this.playbackEvents) {
      if (!this.isAudible(event.partId)) continue;
      if (event.timeSeconds < positionSeconds) continue;
      this.backend.schedule({ ...event, timeSeconds: event.timeSeconds - positionSeconds + delaySeconds });
    }
  }

  async load(model: SoundFontModelId, options: { readonly signal?: AbortSignal } = {}): Promise<void> {
    this.setStatus("loading");
    this.playbackError = null;
    this.backend.stop();
    this.backend.unload();
    this.loadedModel = null;
    this.playbackEvents = [];
    this.playbackPositionSeconds = 0;
    this.playbackDurationSeconds = 0;
    try {
      options.signal?.throwIfAborted();
      const bytes = await this.loader.load(model, options.signal);
      options.signal?.throwIfAborted();
      await this.backend.loadSoundFont(bytes);
      this.loadedModel = model;
      this.setStatus("ready");
    } catch (error) {
      this.setStatus(options.signal?.aborted === true ? "idle" : "error");
      this.playbackError = error instanceof Error ? error : new Error(String(error));
      throw error;
    }
  }

  play(score: ScoreDocument, options: PlaybackOptions = {}): PlaybackBuildResult {
    if (this.loadedModel === null) throw new Error("SOUNDFONT_NOT_LOADED");
    try {
      const result = buildPlaybackEvents(score, options);
      this.backend.stop();
      this.playbackEvents = result.events;
      this.playbackDurationSeconds = result.events.reduce((maximum, event) => Math.max(maximum, event.timeSeconds), 0);
      this.playbackPositionSeconds = 0;
      const startDelaySeconds = Math.max(0, Number(options.startDelaySeconds) || 0);
      this.scheduleFrom(0, startDelaySeconds);
      this.playbackStartedAtSeconds = this.nowSeconds() + startDelaySeconds;
      this.setStatus("playing");
      this.playbackError = null;
      return result;
    } catch (error) {
      this.backend.stop();
      this.setStatus("error");
      this.playbackError = error instanceof Error ? error : new Error(String(error));
      throw error;
    }
  }

  pause(): void {
    if (this.playbackStatus !== "playing") return;
    this.playbackPositionSeconds = Math.min(this.playbackDurationSeconds, Math.max(0, this.nowSeconds() - this.playbackStartedAtSeconds));
    this.backend.stop();
    this.setStatus("paused");
  }

  resume(): void {
    if (this.playbackStatus !== "paused") return;
    this.scheduleFrom(this.playbackPositionSeconds);
    this.playbackStartedAtSeconds = this.nowSeconds() - this.playbackPositionSeconds;
    this.setStatus("playing");
  }

  seek(positionSeconds: number): void {
    if (!Number.isFinite(positionSeconds) || positionSeconds < 0) throw new Error("INVALID_SEEK_POSITION");
    if (this.playbackEvents.length === 0 && this.loadedModel === null) throw new Error("PLAYBACK_NOT_READY");
    this.playbackPositionSeconds = Math.min(this.playbackDurationSeconds, positionSeconds);
    this.backend.stop();
    if (this.playbackStatus === "playing") {
      this.scheduleFrom(this.playbackPositionSeconds);
      this.playbackStartedAtSeconds = this.nowSeconds() - this.playbackPositionSeconds;
    }
  }

  stop(): void {
    this.backend.stop();
    this.playbackPositionSeconds = 0;
    this.setStatus(this.loadedModel === null ? "idle" : "stopped");
  }

  unload(): void {
    this.backend.unload();
    this.mutedParts.clear();
    this.soloedParts.clear();
    this.loadedModel = null;
    this.playbackEvents = [];
    this.playbackDurationSeconds = 0;
    this.playbackPositionSeconds = 0;
    this.setStatus("idle");
    this.playbackError = null;
  }

  get model(): SoundFontModelId | null { return this.loadedModel; }
  get status(): SoundEngineStatus { this.finishIfEnded(); return this.playbackStatus; }
  get positionSeconds(): number {
    this.finishIfEnded();
    if (this.playbackStatus !== "playing") return this.playbackPositionSeconds;
    return Math.min(this.playbackDurationSeconds, Math.max(0, this.nowSeconds() - this.playbackStartedAtSeconds));
  }
  get durationSeconds(): number { return this.playbackDurationSeconds; }
  get presets(): readonly SoundFontPreset[] { return this.backend.listPresets?.() ?? []; }
  connectOutput(node: AudioNode): void { this.backend.connectOutput?.(node); }
  get error(): Error | null { return this.playbackError; }
}

export { DeterministicToneBackend, SpessaSynthBrowserBackend } from "./backend.js";
export type { BrowserSoundBackendOptions, DeterministicTone, DeterministicToneOptions } from "./backend.js";

export type { ChordEvent, Part, ScoreDocument };
