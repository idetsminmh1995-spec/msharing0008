import { WorkletSynthesizer } from "spessasynth_lib";
/**
 * Browser-first SoundFont backend using spessasynth_lib's AudioWorklet wrapper.
 * The host must copy spessasynth_processor.min.js into its served assets and pass
 * its URL because AudioWorklet.addModule resolves URLs relative to the page.
 */
export class SpessaSynthBrowserBackend {
    constructor(context, options) {
        this.context = context;
        this.synth = null;
        this.outputNodes = new Set();
        this.options = {
            workletUrl: options.workletUrl,
            soundBankId: options.soundBankId ?? "m-sharing-soundfont",
            maxVoices: options.maxVoices ?? 64,
        };
    }
    async loadSoundFont(bytes) {
        if (bytes.byteLength === 0)
            throw new Error("SOUNDFONT_EMPTY");
        this.unload();
        await this.context.audioWorklet.addModule(this.options.workletUrl);
        const synth = new WorkletSynthesizer(this.context);
        try {
            await synth.isReady;
            synth.connect(this.context.destination);
            for (const node of this.outputNodes)
                synth.connect(node);
            synth.setSystemParameter("voiceCap", this.options.maxVoices);
            await synth.soundBankManager.addSoundBank(bytes, this.options.soundBankId);
            this.synth = synth;
        }
        catch (error) {
            synth.destroy();
            const detail = error instanceof Error ? error.message : String(error);
            throw new Error(`SOUNDFONT_BACKEND_LOAD_FAILED: ${detail}`);
        }
    }
    schedule(event) {
        const synth = this.synth;
        if (synth === null)
            throw new Error("SOUNDFONT_BACKEND_NOT_LOADED");
        const time = synth.currentTime + event.timeSeconds;
        const options = { time };
        if (event.type === "controller-change") {
            synth.controllerChange(event.channel, (event.controller ?? 0), event.value ?? 0, options);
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
        }
        else {
            synth.noteOff(event.channel, event.midiNote, options);
        }
    }
    stop() {
        this.synth?.stopAll(true);
    }
    connectOutput(node) {
        if (this.outputNodes.has(node))
            return;
        this.outputNodes.add(node);
        this.synth?.connect(node);
    }
    unload() {
        this.synth?.destroy();
        this.synth = null;
        this.outputNodes.clear();
    }
    listPresets() {
        return (this.synth?.presetList ?? []).map((preset) => ({
            name: preset.name,
            program: preset.program,
            bankMSB: preset.bankMSB,
            bankLSB: preset.bankLSB,
            isDrum: preset.isDrum,
        }));
    }
    get loaded() {
        return this.synth !== null;
    }
}
/**
 * Offline test fixture. It intentionally does not decode a SoundFont; it provides
 * a reproducible gate for load/program/scheduling/polyphony/lifecycle behavior.
 */
export class DeterministicToneBackend {
    constructor(polyphonyLimit = 64) {
        this.polyphonyLimit = polyphonyLimit;
        this.loaded = false;
        this.scheduled = [];
        this.activeNotes = new Set();
    }
    async loadSoundFont(bytes) {
        if (bytes.byteLength === 0)
            throw new Error("SOUNDFONT_EMPTY");
        this.loaded = true;
        this.scheduled.length = 0;
        this.activeNotes.clear();
    }
    schedule(event) {
        if (!this.loaded)
            throw new Error("SOUNDFONT_BACKEND_NOT_LOADED");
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
        }
        else {
            this.activeNotes.delete(key);
        }
        this.scheduled.push(event);
    }
    stop() {
        this.activeNotes.clear();
    }
    unload() {
        this.stop();
        this.scheduled.length = 0;
        this.loaded = false;
    }
    renderTone(options = {}) {
        const sampleRate = options.sampleRate ?? 8000;
        const durationSeconds = options.durationSeconds ?? 0.25;
        const presetProgram = options.program ?? 0;
        const frequencyHz = options.frequencyHz ?? 220 + presetProgram;
        const sampleCount = Math.floor(sampleRate * durationSeconds);
        const samples = [];
        for (let index = 0; index < sampleCount; index += 1) {
            const envelope = Math.min(1, index / Math.max(1, sampleRate * 0.01)) * Math.min(1, (sampleCount - index) / Math.max(1, sampleRate * 0.03));
            samples.push(Math.round(Math.sin((2 * Math.PI * frequencyHz * index) / sampleRate) * envelope * 0.5 * 32767));
        }
        return { sampleRate, samples, presetProgram };
    }
    get scheduledEvents() {
        return this.scheduled;
    }
    get isLoaded() {
        return this.loaded;
    }
}
