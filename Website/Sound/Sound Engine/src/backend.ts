import { WorkletSynthesizer } from "spessasynth_lib";
import type { PlaybackEvent, SoundBackend, SoundFontPreset } from "./index.js";

type SynthController = Parameters<WorkletSynthesizer["controllerChange"]>[1];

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
export class SpessaSynthBrowserBackend implements SoundBackend {
  private synth: WorkletSynthesizer | null = null;
  private readonly outputNodes = new Set<AudioNode>();
  private readonly options: Required<Pick<BrowserSoundBackendOptions, "soundBankId" | "maxVoices">> & Pick<BrowserSoundBackendOptions, "workletUrl">;

  constructor(
    private readonly context: AudioContext,
    options: BrowserSoundBackendOptions,
  ) {
    this.options = {
      workletUrl: options.workletUrl,
      soundBankId: options.soundBankId ?? "m-sharing-soundfont",
      maxVoices: options.maxVoices ?? 64,
    };
  }

  async loadSoundFont(bytes: ArrayBuffer): Promise<void> {
    if (bytes.byteLength === 0) throw new Error("SOUNDFONT_EMPTY");
    this.unload();
    await this.context.audioWorklet.addModule(this.options.workletUrl);
    const synth = new WorkletSynthesizer(this.context);
    try {
      await synth.isReady;
      synth.connect(this.context.destination);
      for (const node of this.outputNodes) synth.connect(node);
      synth.setSystemParameter("voiceCap", this.options.maxVoices);
      await synth.soundBankManager.addSoundBank(bytes, this.options.soundBankId);
      this.synth = synth;
    } catch (error) {
      synth.destroy();
      const detail = error instanceof Error ? error.message : String(error);
      throw new Error(`SOUNDFONT_BACKEND_LOAD_FAILED: ${detail}`);
    }
  }

  schedule(event: PlaybackEvent): void {
    const synth = this.synth;
    if (synth === null) throw new Error("SOUNDFONT_BACKEND_NOT_LOADED");
    const time = synth.currentTime + event.timeSeconds;
    const options = { time };
    if (event.type === "controller-change") {
      synth.controllerChange(event.channel, (event.controller ?? 0) as SynthController, event.value ?? 0, options);
      return;
    }
    if (event.type === "pitch-bend") {
      const bend = Math.max(-1, Math.min(1, event.value ?? 0));
      synth.pitchWheel(event.channel, Math.round(8192 + bend * 8191), options);
      return;
    }
    if (event.type === "note-on") {
      if (event.volume !== undefined) {
        synth.controllerChange(event.channel, 7, Math.round(Math.max(0, Math.min(1, event.volume)) * 127), options);
      }
      if (event.pan !== undefined) {
        synth.controllerChange(event.channel, 10, Math.round((Math.max(-1, Math.min(1, event.pan)) + 1) * 63.5), options);
      }
      if (event.bank !== undefined) {
        synth.controllerChange(event.channel, 0, (event.bank >> 7) & 0x7f, options);
        synth.controllerChange(event.channel, 32, event.bank & 0x7f, options);
      }
      synth.programChange(event.channel, event.program, options);
      synth.noteOn(event.channel, event.midiNote, Math.round(event.velocity * 127), options);
    } else {
      synth.noteOff(event.channel, event.midiNote, options);
    }
  }

  stop(): void {
    this.synth?.stopAll(true);
  }

  connectOutput(node: AudioNode): void {
    if (this.outputNodes.has(node)) return;
    this.outputNodes.add(node);
    this.synth?.connect(node);
  }

  unload(): void {
    this.synth?.destroy();
    this.synth = null;
    this.outputNodes.clear();
  }

  listPresets(): readonly SoundFontPreset[] {
    return (this.synth?.presetList ?? []).map((preset) => ({
      name: preset.name,
      program: preset.program,
      bankMSB: preset.bankMSB,
      bankLSB: preset.bankLSB,
      isDrum: preset.isDrum,
    }));
  }

  get loaded(): boolean {
    return this.synth !== null;
  }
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
export class DeterministicToneBackend implements SoundBackend {
  private loaded = false;
  private readonly scheduled: PlaybackEvent[] = [];
  private readonly activeNotes = new Set<string>();

  constructor(readonly polyphonyLimit = 64) {}

  async loadSoundFont(bytes: ArrayBuffer): Promise<void> {
    if (bytes.byteLength === 0) throw new Error("SOUNDFONT_EMPTY");
    this.loaded = true;
    this.scheduled.length = 0;
    this.activeNotes.clear();
  }

  schedule(event: PlaybackEvent): void {
    if (!this.loaded) throw new Error("SOUNDFONT_BACKEND_NOT_LOADED");
    if (event.type === "controller-change" || event.type === "pitch-bend") {
      this.scheduled.push(event);
      return;
    }
    const key = `${event.channel}:${event.midiNote}`;
    if (event.type === "note-on") {
      if (!this.activeNotes.has(key) && this.activeNotes.size >= this.polyphonyLimit) {
        throw new Error("SYNTH_POLYPHONY_LIMIT");
      }
      this.activeNotes.add(key);
    } else {
      this.activeNotes.delete(key);
    }
    this.scheduled.push(event);
  }

  stop(): void {
    this.activeNotes.clear();
  }

  unload(): void {
    this.stop();
    this.scheduled.length = 0;
    this.loaded = false;
  }

  renderTone(options: DeterministicToneOptions = {}): DeterministicTone {
    const sampleRate = options.sampleRate ?? 8000;
    const durationSeconds = options.durationSeconds ?? 0.25;
    const presetProgram = options.program ?? 0;
    const frequencyHz = options.frequencyHz ?? 220 + presetProgram;
    const sampleCount = Math.floor(sampleRate * durationSeconds);
    const samples: number[] = [];
    for (let index = 0; index < sampleCount; index += 1) {
      const envelope = Math.min(1, index / Math.max(1, sampleRate * 0.01)) * Math.min(1, (sampleCount - index) / Math.max(1, sampleRate * 0.03));
      samples.push(Math.round(Math.sin((2 * Math.PI * frequencyHz * index) / sampleRate) * envelope * 0.5 * 32767));
    }
    return { sampleRate, samples, presetProgram };
  }

  get scheduledEvents(): readonly PlaybackEvent[] {
    return this.scheduled;
  }

  get isLoaded(): boolean {
    return this.loaded;
  }
}
