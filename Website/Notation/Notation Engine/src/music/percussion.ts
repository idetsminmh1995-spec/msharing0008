import type { NoteheadShapeName } from "../document/model.js";
export type PercussionNoteheadShape = NoteheadShapeName;

export interface PercussionInstrumentMapping {
  readonly staffPosition: number;
  readonly notehead: PercussionNoteheadShape;
  readonly stemDirection: "up" | "down";
}

const CATALOG: readonly { readonly aliases: readonly string[]; readonly mapping: PercussionInstrumentMapping }[] = [
  { aliases: ["bass drum", "bass drum 1", "bass drum 2", "kick", "kick drum"], mapping: { staffPosition: 0, notehead: "normal", stemDirection: "up" } },
  { aliases: ["snare", "snare drum", "side drum", "acoustic snare"], mapping: { staffPosition: 4, notehead: "normal", stemDirection: "up" } },
  { aliases: ["closed hi-hat", "closed hihat", "hi-hat", "hihat", "pedal hi-hat"], mapping: { staffPosition: 8, notehead: "x", stemDirection: "up" } },
  { aliases: ["open hi-hat", "open hihat"], mapping: { staffPosition: 8, notehead: "x", stemDirection: "up" } },
  { aliases: ["ride cymbal", "ride bell", "crash cymbal", "crash"], mapping: { staffPosition: 6, notehead: "x", stemDirection: "up" } },
  { aliases: ["high tom", "hi tom", "high floor tom"], mapping: { staffPosition: 6, notehead: "normal", stemDirection: "up" } },
  { aliases: ["low tom", "lo tom", "low floor tom"], mapping: { staffPosition: 2, notehead: "normal", stemDirection: "down" } },
  { aliases: ["tambourine"], mapping: { staffPosition: 6, notehead: "diamond", stemDirection: "up" } },
  { aliases: ["cowbell"], mapping: { staffPosition: 4, notehead: "triangle", stemDirection: "up" } },
  { aliases: ["triangle"], mapping: { staffPosition: 6, notehead: "triangle", stemDirection: "up" } },
];

function normalize(value: string): string {
  return value.toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
}

export function percussionInstrumentMapping(id: string | undefined, name: string | undefined): PercussionInstrumentMapping | undefined {
  const haystack = [id, name].filter((value): value is string => value !== undefined).map(normalize).join(" ");
  for (const entry of CATALOG) if (entry.aliases.some((alias) => haystack.includes(alias))) return entry.mapping;
  return undefined;
}
