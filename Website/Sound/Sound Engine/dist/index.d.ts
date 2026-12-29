import { type ChordEvent, type Part, type ScoreDocument } from "m-sharing-notation-engine";
export declare const SOUND_ENGINE_VERSION: "0.2.0";
export declare const SOUND_ENGINE_MANIFEST_URL: string;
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
export declare const SOUND_FONT_MODELS: Readonly<Record<SoundFontModelId, SoundFontModel>>;
export declare function parseSoundFontManifest(value: unknown): SoundFontManifest;
export declare function soundFontModelsFromManifest(manifest: SoundFontManifest): Readonly<Record<SoundFontModelId, SoundFontModel>>;
export declare function loadSoundFontManifest(url?: string, fetchImpl?: typeof fetch): Promise<SoundFontManifest>;
export declare function soundFontUrl(model: SoundFontModelId, models?: Readonly<Record<SoundFontModelId, SoundFontModel>>, baseUrl?: string): string;
export interface SoundFontLoadProgress {
    readonly loadedBytes: number;
    readonly totalBytes: number;
}
export type SoundFontProgressCallback = (progress: SoundFontLoadProgress) => void;
export interface SoundFontLoader {
    load(model: SoundFontModelId, signal?: AbortSignal, onProgress?: SoundFontProgressCallback): Promise<ArrayBuffer>;
}
export declare class RepoSoundFontLoader implements SoundFontLoader {
    private readonly fetchImpl;
    private readonly models;
    private readonly urlFor;
    constructor(fetchImpl?: typeof fetch, models?: Readonly<Record<SoundFontModelId, SoundFontModel>>, urlFor?: (model: SoundFontModelId) => string);
    load(model: SoundFontModelId, signal?: AbortSignal, onProgress?: SoundFontProgressCallback): Promise<ArrayBuffer>;
}
export type PlaybackDiagnosticCode = "MISSING_EVENT_ONSET" | "UNSUPPORTED_NAVIGATION" | "INVALID_TEMPO" | "UNSUPPORTED_GRACE_NOTES" | "UNSUPPORTED_UNPITCHED_EVENT" | "UNSUPPORTED_PERCUSSION_MAPPING" | "UNSUPPORTED_DYNAMIC" | "NOTATION_TIMELINE";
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
    readonly swing?: {
        readonly ratio?: number;
        readonly unit?: 8 | 16;
    };
    readonly startDelaySeconds?: number;
}
export declare function buildPlaybackEvents(score: ScoreDocument, options?: PlaybackOptions): PlaybackBuildResult;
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
export declare class SoundEngine {
    private readonly loader;
    private readonly backend;
    private readonly options;
    private loadedModel;
    private playbackEvents;
    private playbackDurationSeconds;
    private playbackPositionSeconds;
    private playbackStartedAtSeconds;
    private playbackStatus;
    private playbackError;
    private readonly mutedParts;
    private readonly soloedParts;
    constructor(loader: SoundFontLoader, backend: SoundBackend, options?: SoundEngineOptions);
    private nowSeconds;
    private setStatus;
    private finishIfEnded;
    private isAudible;
    private reschedule;
    setMuted(partId: string, muted: boolean): void;
    setSoloed(partId: string, soloed: boolean): void;
    clearMixer(): void;
    isMuted(partId: string): boolean;
    isSoloed(partId: string): boolean;
    private scheduleFrom;
    load(model: SoundFontModelId, options?: {
        readonly signal?: AbortSignal;
    }): Promise<void>;
    play(score: ScoreDocument, options?: PlaybackOptions): PlaybackBuildResult;
    pause(): void;
    resume(): void;
    seek(positionSeconds: number): void;
    stop(): void;
    unload(): void;
    get model(): SoundFontModelId | null;
    get status(): SoundEngineStatus;
    get positionSeconds(): number;
    get durationSeconds(): number;
    get presets(): readonly SoundFontPreset[];
    connectOutput(node: AudioNode): void;
    get error(): Error | null;
}
export { DeterministicToneBackend, SpessaSynthBrowserBackend } from "./backend.js";
export type { BrowserSoundBackendOptions, DeterministicTone, DeterministicToneOptions } from "./backend.js";
export type { ChordEvent, Part, ScoreDocument };
