import { readMusicFile } from "./musicxml.js";
import type { ReadOptions, ReadResult } from "./types.js";

/** Read a score from text or bytes and dispatch by filename/content. */
export function readScore(input: string | Uint8Array | ArrayBuffer, options: ReadOptions = {}): ReadResult {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input;
  return readMusicFile(bytes, options);
}
