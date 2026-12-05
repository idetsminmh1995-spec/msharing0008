import type { ChordSymbol } from "../document/model.js";

export const MUSICXML_CHORD_QUALITIES = [
  "none", "major", "minor", "augmented", "diminished", "dominant", "major-seventh", "minor-seventh", "diminished-seventh", "augmented-seventh", "half-diminished", "major-minor", "major-sixth", "minor-sixth", "dominant-ninth", "major-ninth", "minor-ninth", "dominant-11th", "major-11th", "minor-11th", "dominant-13th", "major-13th", "minor-13th", "suspended-second", "suspended-fourth", "power", "pedal", "Tristan", "Italian", "French", "German", "Neapolitan", "other",
] as const;

export type MusicXmlChordQuality = typeof MUSICXML_CHORD_QUALITIES[number];

const ALIASES: Readonly<Record<string, MusicXmlChordQuality>> = {
  M: "major",
  maj: "major",
  m: "minor",
  min: "minor",
  aug: "augmented",
  dim: "diminished",
  dom: "dominant",
  "7": "dominant",
  "maj7": "major-seventh",
  Δ7: "major-seventh",
  "m7": "minor-seventh",
  "dim7": "diminished-seventh",
  ø: "half-diminished",
  "+7": "augmented-seventh",
  sus2: "suspended-second",
  sus4: "suspended-fourth",
  "5": "power",
};

const LABELS: Readonly<Record<MusicXmlChordQuality, string>> = {
  none: "",
  major: "",
  minor: "m",
  augmented: "+",
  diminished: "°",
  dominant: "7",
  "major-seventh": "Δ7",
  "minor-seventh": "m7",
  "diminished-seventh": "°7",
  "augmented-seventh": "+7",
  "half-diminished": "ø7",
  "major-minor": "mΔ7",
  "major-sixth": "6",
  "minor-sixth": "m6",
  "dominant-ninth": "9",
  "major-ninth": "Δ9",
  "minor-ninth": "m9",
  "dominant-11th": "11",
  "major-11th": "Δ11",
  "minor-11th": "m11",
  "dominant-13th": "13",
  "major-13th": "Δ13",
  "minor-13th": "m13",
  "suspended-second": "sus2",
  "suspended-fourth": "sus4",
  power: "5",
  pedal: "pedal",
  Tristan: "Tristan",
  Italian: "It+6",
  French: "Fr+6",
  German: "Ger+6",
  Neapolitan: "N",
  other: "",
};

export interface ChordQualityResolution {
  readonly input: string;
  readonly canonical: MusicXmlChordQuality | undefined;
  readonly label: string;
  readonly supported: boolean;
}

export function resolveChordQuality(value: string): ChordQualityResolution {
  const input = value.trim();
  const canonical = (MUSICXML_CHORD_QUALITIES as readonly string[]).includes(input)
    ? input as MusicXmlChordQuality
    : ALIASES[input];
  return { input, canonical, label: canonical === undefined ? input : LABELS[canonical], supported: canonical !== undefined };
}

export function chordSymbolLabel(symbol: ChordSymbol): string {
  const quality = resolveChordQuality(symbol.quality);
  const root = `${symbol.root.step}${alterationLabel(symbol.root.alter)}`;
  const degrees = (symbol.alterations ?? []).map((degree) => {
    const alteration = alterationLabel(degree.alter);
    if (degree.type === "subtract") return `no${degree.degree}`;
    if (degree.type === "add") return `add${alteration}${degree.degree}`;
    return `${alteration}${degree.degree}`;
  }).join("");
  const bass = symbol.bass === undefined ? "" : `/${symbol.bass.step}${alterationLabel(symbol.bass.alter)}`;
  return `${root}${quality.label}${degrees}${bass}`;
}

function alterationLabel(value: number): string {
  if (value === 1) return "♯";
  if (value === -1) return "♭";
  if (value === 2) return "𝄪";
  if (value === -2) return "𝄫";
  return "";
}
