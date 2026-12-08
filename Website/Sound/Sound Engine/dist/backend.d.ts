import type { PlaybackEvent, SoundBackend, SoundFontPreset } from "./index.js";
export interface BrowserSoundBackendOptions {
    readonly workletUrl: URL | string;
    readonly soundBankId?: string;
    readonly maxVoices?: number;
}
/**
 * Browser-first SoundFont backend using spessasynth_lib's AudioWorklet wrapper.
 * The host must copy spessasynth_processor.min.js into its served assets and pass
 * its URL because AudioWorklet.addModule resolves URLs relative to the page.
 */
export declare class SpessaSynthBrowserBackend implements SoundBackend {
    private readonly context;
    private synth;
    private readonly outputNodes;
    private readonly options;
    constructor(context: AudioContext, options: BrowserSoundBackendOptions);
    loadSoundFont(bytes: ArrayBuffer): Promise<void>;
    schedule(event: PlaybackEvent): void;
    stop(): void;
    connectOutput(node: AudioNode): void;
    unload(): void;
    listPresets(): readonly SoundFontPreset[];
    get loaded(): boolean;
}
export interface DeterministicToneOptions {
    readonly sampleRate?: number;
    readonly durationSeconds?: number;
    readonly program?: number;
    readonly frequencyHz?: number;
}
export interface DeterministicTone {
    readonly sampleRate: number;
    readonly samples: readonly number[];
    readonly presetProgram: number;
}
/**
 * Offline test fixture. It intentionally does not decode a SoundFont; it provides
 * a reproducible gate for load/program/scheduling/polyphony/lifecycle behavior.
 */
export declare class DeterministicToneBackend implements SoundBackend {
    readonly polyphonyLimit: number;
    private loaded;
    private readonly scheduled;
    private readonly activeNotes;
    constructor(polyphonyLimit?: number);
    loadSoundFont(bytes: ArrayBuffer): Promise<void>;
    schedule(event: PlaybackEvent): void;
    stop(): void;
    unload(): void;
    renderTone(options?: DeterministicToneOptions): DeterministicTone;
    get scheduledEvents(): readonly PlaybackEvent[];
    get isLoaded(): boolean;
}
