export const SOUND_ENGINE_VERSION = "0.1.0";
export const R2_PUBLIC_BASE = "https://pub-0b3068d26b824f80ad0e157d133e1f6c.r2.dev";
export const SOUND_FONT_MODELS = {
    "muse-score-general": {
        id: "muse-score-general",
        displayName: "MuseScore General SF2",
        format: "sf2",
        objectKey: "SoundEngine/Model 1/MuseScore_General.sf2",
        bytes: 215614036,
        sha256: "ee51d2c4b1525e70f19a45909c4fd7a2e26d91d115fa89dbf5a6bc413d8b9bf3",
        source: "https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf2",
    },
    "fluid-r3-gm": {
        id: "fluid-r3-gm",
        displayName: "FluidR3 GM",
        format: "sf2",
        objectKey: "SoundEngine/Model 2/FluidR3_GM.sf2",
        bytes: 148398306,
        sha256: "74594e8f4250680adf590507a306655a299935343583256f3b722c48a1bc1cb0",
        source: "https://github.com/pianobooster/fluid-soundfont/releases/tag/v3.1",
    },
    "ms-basic": {
        id: "ms-basic",
        displayName: "MuseScore MS Basic",
        format: "sf3",
        objectKey: "SoundEngine/Model 3/MS Basic.sf3",
        bytes: 51278610,
        sha256: "5ea2375e8bd7d8e71def1036978c1621e85b66934169b6a2744b27b9b3c2d99c",
        source: "https://github.com/musescore/MuseScore/tree/deprecated_master/share/sound",
    },
};
export function soundFontUrl(model) {
    return `${R2_PUBLIC_BASE}/${SOUND_FONT_MODELS[model].objectKey.split("/").map(encodeURIComponent).join("/")}`;
}
export class R2SoundFontLoader {
    constructor(fetchImpl = fetch) {
        this.fetchImpl = fetchImpl;
    }
    async load(model, signal) {
        const init = signal === undefined ? {} : { signal };
        const response = await this.fetchImpl(soundFontUrl(model), init);
        if (!response.ok)
            throw new Error(`SOUNDFONT_FETCH_FAILED: ${response.status} ${response.statusText}`);
        const expected = SOUND_FONT_MODELS[model].bytes;
        const bytes = await response.arrayBuffer();
        if (bytes.byteLength !== expected)
            throw new Error(`SOUNDFONT_SIZE_MISMATCH: expected ${expected}, received ${bytes.byteLength}`);
        return bytes;
    }
}
const DEFAULT_TEMPO_BPM = 120;
const DEFAULT_VELOCITY = 0.8;
const PROGRAM_BY_FAMILY = {
    keyboard: 0,
    strings: 48,
    plucked: 24,
    woodwind: 72,
    brass: 56,
    voice: 52,
    percussion: 0,
    other: 0,
};
function rationalToNumber(value) {
    return value.numerator / value.denominator;
}
function pitchToMidi(pitch, transposition) {
    const semitones = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    return 12 * (pitch.octave + 1) + (semitones[pitch.step] ?? 0) + pitch.alter + transposition;
}
function eventPitches(event) {
    if (event.kind === "note")
        return [event.pitch];
    if (event.kind === "chord")
        return event.pitches;
    return [];
}
function eventTies(event, index) {
    if (event.kind === "note") {
        const ties = {};
        if (event.tieStart !== undefined)
            ties.tieStart = event.tieStart;
        if (event.tieStop !== undefined)
            ties.tieStop = event.tieStop;
        return ties;
    }
    if (event.kind === "chord")
        return event.pitchTies?.[index] ?? {};
    return {};
}
function eventDurationWholeNotes(event) {
    const tuplet = event.tuplet;
    return (event.duration.numerator / event.duration.denominator) * (tuplet?.normal ?? 1) / (tuplet?.actual ?? 1);
}
function measureSecondsPerWholeNote(measure, options, diagnostics, partId) {
    const tempo = measure.tempo;
    const bpm = tempo?.beatsPerMinute ?? options.defaultTempoBpm ?? DEFAULT_TEMPO_BPM;
    const beatUnit = tempo?.beatUnit ?? 4;
    if (!Number.isFinite(bpm) || bpm <= 0 || !Number.isInteger(beatUnit) || beatUnit <= 0) {
        diagnostics.push({ severity: "error", code: "INVALID_TEMPO", message: `Invalid tempo in part ${partId}`, partId });
        return 60 / DEFAULT_TEMPO_BPM * 4;
    }
    return (60 / bpm) * beatUnit;
}
export function buildPlaybackEvents(score, options = {}) {
    const events = [];
    const diagnostics = [];
    for (const part of score.parts) {
        const isPercussion = part.instrument?.family === "percussion";
        const channel = isPercussion ? 9 : 0;
        const program = PROGRAM_BY_FAMILY[part.instrument?.family ?? "other"] ?? 0;
        const transposition = options.concertPitch === false ? 0 : part.instrument?.transposition?.chromaticSemitones ?? 0;
        for (const staff of part.staves) {
            let elapsedSeconds = 0;
            for (const measure of staff.measures) {
                const secondsPerWhole = measureSecondsPerWholeNote(measure, options, diagnostics, part.id);
                for (const direction of measure.directions ?? []) {
                    if (direction.kind === "navigation")
                        diagnostics.push({ severity: "warning", code: "UNSUPPORTED_NAVIGATION", message: `Navigation mark ${direction.value} on measure ${measure.number} is not traversed`, partId: part.id });
                }
                for (const barline of measure.barlines ?? []) {
                    if (barline.repeat !== undefined || barline.ending !== undefined)
                        diagnostics.push({ severity: "warning", code: "UNSUPPORTED_NAVIGATION", message: `Repeat or ending on measure ${measure.number} is not traversed`, partId: part.id });
                }
                for (const voice of measure.voices) {
                    for (const event of voice.events) {
                        if (event.kind === "rest")
                            continue;
                        if (event.kind === "unpitched") {
                            diagnostics.push({ severity: "warning", code: "UNSUPPORTED_UNPITCHED_EVENT", message: `Unpitched event ${event.id} has no deterministic SF2 drum-key mapping`, partId: part.id, eventId: event.id });
                            continue;
                        }
                        if (event.onsetPosition === undefined) {
                            diagnostics.push({ severity: "error", code: "MISSING_EVENT_ONSET", message: `Event ${event.id} has no exact onsetPosition`, partId: part.id, eventId: event.id });
                            continue;
                        }
                        if ("graceNotes" in event && event.graceNotes?.length)
                            diagnostics.push({ severity: "warning", code: "UNSUPPORTED_GRACE_NOTES", message: `Grace notes on ${event.id} are deferred`, partId: part.id, eventId: event.id });
                        const timeSeconds = elapsedSeconds + rationalToNumber(event.onsetPosition) * secondsPerWhole;
                        const durationSeconds = eventDurationWholeNotes(event) * secondsPerWhole;
                        for (const [index, pitch] of eventPitches(event).entries()) {
                            const tie = eventTies(event, index);
                            const midiNote = pitchToMidi(pitch, transposition);
                            if (!tie.tieStop)
                                events.push({ type: "note-on", partId: part.id, eventId: event.id, channel, program, midiNote, timeSeconds, durationSeconds, velocity: options.velocity ?? DEFAULT_VELOCITY });
                            if (!tie.tieStart)
                                events.push({ type: "note-off", partId: part.id, eventId: event.id, channel, program, midiNote, timeSeconds: timeSeconds + durationSeconds, durationSeconds, velocity: 0 });
                        }
                    }
                }
                elapsedSeconds += (measure.meter.beats / measure.meter.beatUnit) * secondsPerWhole;
            }
        }
    }
    events.sort((left, right) => {
        const time = left.timeSeconds - right.timeSeconds;
        if (time !== 0)
            return time;
        if (left.type !== right.type)
            return left.type === "note-off" ? -1 : 1;
        return left.midiNote - right.midiNote;
    });
    return { events, diagnostics };
}
export class SoundEngine {
    constructor(loader, backend) {
        this.loader = loader;
        this.backend = backend;
        this.loadedModel = null;
    }
    async load(model) {
        const bytes = await this.loader.load(model);
        await this.backend.loadSoundFont(bytes);
        this.loadedModel = model;
    }
    play(score, options = {}) {
        if (this.loadedModel === null)
            throw new Error("SOUNDFONT_NOT_LOADED");
        const result = buildPlaybackEvents(score, options);
        for (const event of result.events)
            this.backend.schedule(event);
        return result;
    }
    stop() { this.backend.stop(); }
    unload() { this.backend.unload(); this.loadedModel = null; }
    get model() { return this.loadedModel; }
}
export { DeterministicToneBackend, SpessaSynthBrowserBackend } from "./backend.js";
