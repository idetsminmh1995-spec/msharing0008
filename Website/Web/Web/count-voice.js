export const COUNT_VOICE_R2_BASE = "https://pub-0b3068d26b824f80ad0e157d133e1f6c.r2.dev";

export const COUNT_VOICE_FOLDERS = {
  "Count Voice 1": ["Counts  vocal", "Counts vocal", "Voices"],
  "Count Voice 2": ["Voices", "Counts  vocal", "Counts vocal"],
};

export const COUNT_VOICE_NONE = "None";

const FILE_NAMES = (beat) => [`M${beat}.wav`, `${beat}.wav`];

export function countVoiceFolderCandidates(voice) {
  return COUNT_VOICE_FOLDERS[voice] ?? COUNT_VOICE_FOLDERS["Count Voice 1"];
}

export function countVoiceFileCandidates(voice, beat, baseUrl = COUNT_VOICE_R2_BASE) {
  const base = String(baseUrl).replace(/\/+$/, "");
  return countVoiceFolderCandidates(voice).flatMap((folder) =>
    FILE_NAMES(beat).map((name) => `${base}/${encodeURIComponent(folder)}/${encodeURIComponent(name)}`),
  );
}

async function readBuffer(context, url, fetchImpl) {
  const signal = typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
    ? AbortSignal.timeout(4000)
    : undefined;
  const response = await fetchImpl(url, { cache: "force-cache", signal });
  if (!response?.ok) return null;
  const bytes = await response.arrayBuffer();
  if (!bytes || bytes.byteLength === 0) return null;
  return context.decodeAudioData(bytes.slice(0));
}

/**
 * Load one R2 recording per beat. The first beat decides which folder the
 * selected voice uses; the remaining beats stay in that folder so a missing
 * alternate name does not turn into one failed request per beat.
 */
export async function loadCountVoiceBuffers(context, options = {}) {
  const voice = options.voice ?? "Count Voice 1";
  const beats = Math.max(0, Math.floor(Number(options.beats) || 0));
  if (voice === COUNT_VOICE_NONE || beats === 0) {
    return { buffers: new Map(), source: null, diagnostics: [] };
  }
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const baseUrl = options.baseUrl ?? COUNT_VOICE_R2_BASE;
  const diagnostics = [];
  let folder = null;
  let first = null;

  for (const candidate of countVoiceFolderCandidates(voice)) {
    for (const name of FILE_NAMES(1)) {
      const url = `${String(baseUrl).replace(/\/+$/, "")}/${encodeURIComponent(candidate)}/${encodeURIComponent(name)}`;
      try {
        const buffer = await readBuffer(context, url, fetchImpl);
        if (buffer) {
          folder = candidate;
          first = { buffer, url };
          break;
        }
      } catch (error) {
        diagnostics.push({ code: "COUNT_VOICE_READ_FAILED", url, message: error?.message || String(error) });
      }
    }
    if (first) break;
  }

  if (!first) {
    diagnostics.push({
      code: "COUNT_VOICE_R2_MISSING",
      message: `No Count Voice recording was found for ${voice} under ${baseUrl}.`,
    });
    return { buffers: new Map(), source: null, diagnostics };
  }

  const buffers = new Map([[1, first]]);
  const base = String(baseUrl).replace(/\/+$/, "");
  for (let beat = 2; beat <= beats; beat += 1) {
    let loaded = null;
    for (const name of FILE_NAMES(beat)) {
      const url = `${base}/${encodeURIComponent(folder)}/${encodeURIComponent(name)}`;
      try {
        const buffer = await readBuffer(context, url, fetchImpl);
        if (buffer) {
          loaded = { buffer, url };
          break;
        }
      } catch (error) {
        diagnostics.push({ code: "COUNT_VOICE_READ_FAILED", url, message: error?.message || String(error) });
      }
    }
    if (loaded) buffers.set(beat, loaded);
    else diagnostics.push({ code: "COUNT_VOICE_BEAT_MISSING", message: `Count Voice ${voice} has no recording for beat ${beat}.` });
  }

  return { buffers, source: folder, diagnostics };
}

function clickAt(context, destination, time, volume = 1) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.frequency.value = 1200;
  gain.gain.setValueAtTime(0.25 * volume, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);
  oscillator.connect(gain).connect(destination);
  oscillator.start(time);
  oscillator.stop(time + 0.07);
}

/**
 * Schedule one bar of count recordings. A missing recording falls back to a
 * short click so the count-in keeps the score's timing instead of vanishing.
 */
export function scheduleCountVoice(context, destination, buffers, options = {}) {
  const beats = Math.max(0, Math.floor(Number(options.beats) || 0));
  const startTime = Number(options.startTime);
  const beatDuration = Number(options.beatDuration);
  const volume = Math.min(1, Math.max(0, Number(options.volume ?? 1)));
  if (beats === 0 || !Number.isFinite(startTime) || !(beatDuration > 0)) return { sources: [], missing: [] };
  const sources = [];
  const missing = [];
  for (let beat = 1; beat <= beats; beat += 1) {
    const entry = buffers?.get(beat) ?? buffers?.get(((beat - 1) % Math.max(1, buffers?.size ?? 1)) + 1);
    const time = startTime + (beat - 1) * beatDuration;
    if (!entry?.buffer) {
      missing.push(beat);
      clickAt(context, destination, time, volume);
      continue;
    }
    const source = context.createBufferSource();
    source.buffer = entry.buffer;
    if (volume < 1) {
      const gain = context.createGain();
      gain.gain.value = volume;
      source.connect(gain).connect(destination);
    } else {
      source.connect(destination);
    }
    source.start(time);
    sources.push(source);
  }
  return { sources, missing };
}

export function countVoiceBeatDuration(bpm) {
  const value = Number(bpm);
  return Number.isFinite(value) && value > 0 ? 60 / value : 0;
}

export function countInSecondsFor(meter, bpm) {
  const beats = Math.max(0, Math.floor(Number(meter?.beatCount) || 0));
  const beatDuration = countVoiceBeatDuration(bpm);
  return beats > 0 && beatDuration > 0 ? beats * beatDuration : 0;
}
