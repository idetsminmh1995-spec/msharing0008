import { toCanonicalScore, toWriterDocument } from "./writer-score-adapter.js?v=e5d92be857cc";

function bytesOf(input) {
  if (typeof input === "string") return new TextEncoder().encode(input);
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (ArrayBuffer.isView(input)) return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  throw new TypeError("A score file must be text, bytes, or an ArrayBuffer");
}

/**
 * Read every notation format the engine supports through one host path.
 * MusicXML, MXL, MuseScore, ABC and MEI are canonicalised; MIDI is first
 * converted to a generated score, then canonicalised the same way.
 */
export function readNotationFile(input, options = {}) {
  const engine = globalThis.MSharingNotationEngine;
  if (!engine) {
    return {
      format: "unknown", score: null, sourceScore: null, document: null,
      diagnostics: [{ code: "NOTATION_ENGINE_MISSING", severity: "error", message: "The Notation Engine browser bundle is not loaded." }],
    };
  }
  const filename = String(options.filename ?? "score.musicxml");
  const bytes = bytesOf(input);
  const read = engine.readMusicFile(bytes, { filename });
  const diagnostics = [...read.diagnostics];
  let sourceScore = read.score;
  let format = read.format;
  if (format === "midi") {
    if (read.midi === undefined || typeof engine.midiToScore !== "function") {
      diagnostics.push({ code: "MIDI_PREVIEW_UNAVAILABLE", severity: "error", message: "The Notation Engine MIDI preview adapter is not loaded." });
      return { format, score: null, sourceScore: null, document: null, diagnostics };
    }
    sourceScore = engine.midiToScore(read.midi, { title: options.title ?? filename });
    diagnostics.push({ code: "MIDI_NOTATION_PREVIEW", severity: "warning", message: "MIDI has no written notation; this is a generated preview from note timing and pitch." });
  }
  if (sourceScore === undefined) {
    return { format, score: null, sourceScore: null, document: null, diagnostics };
  }
  try {
    const document = toWriterDocument(sourceScore);
    const score = toCanonicalScore(document, engine);
    return { format, score, sourceScore, document, diagnostics };
  } catch (error) {
    diagnostics.push({ code: "CANONICAL_SCORE_FAILED", severity: "error", message: error instanceof Error ? error.message : String(error) });
    return { format, score: null, sourceScore, document: null, diagnostics };
  }
}
