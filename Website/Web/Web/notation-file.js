function bytesOf(input) {
  if (typeof input === "string") return new TextEncoder().encode(input);
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (ArrayBuffer.isView(input)) return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  throw new TypeError("A score file must be text, bytes, or an ArrayBuffer");
}

/**
 * Read every notation format through the canonical Notation Engine boundary.
 * The returned score is the Engine's ScoreDocument; Writer-shaped conversion is
 * deliberately not part of the file-open path.
 */
export function readNotationFile(input, options = {}) {
  const engine = globalThis.MSharingNotationEngine;
  if (!engine) {
    return {
      format: "unknown", score: null, sourceScore: null,
      diagnostics: [{ code: "NOTATION_ENGINE_MISSING", severity: "error", message: "The Notation Engine browser bundle is not loaded." }],
    };
  }
  const filename = String(options.filename ?? "score.musicxml");
  const bytes = bytesOf(input);
  const read = engine.readMusicFile(bytes, { filename });
  const diagnostics = [...read.diagnostics];
  let score = read.score;
  const format = read.format;
  if (format === "midi") {
    if (read.midi === undefined || typeof engine.midiToScore !== "function") {
      diagnostics.push({ code: "MIDI_PREVIEW_UNAVAILABLE", severity: "error", message: "The Notation Engine MIDI preview adapter is not loaded." });
      return { format, score: null, sourceScore: null, diagnostics };
    }
    score = engine.midiToScore(read.midi, { title: options.title ?? filename });
    diagnostics.push({ code: "MIDI_NOTATION_PREVIEW", severity: "warning", message: "MIDI has no written notation; this is a generated preview from note timing and pitch." });
  }
  if (score === undefined) return { format, score: null, sourceScore: null, diagnostics };
  return { format, score, sourceScore: score, diagnostics };
}
