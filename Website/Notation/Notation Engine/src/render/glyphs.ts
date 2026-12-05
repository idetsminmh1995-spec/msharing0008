export type GlyphId =
  | "notehead-filled"
  | "notehead-open"
  | "notehead-whole"
  | "notehead-x"
  | "notehead-diamond"
  | "notehead-triangle"
  | "notehead-square"
  | "grace-slash"
  | "rest-whole"
  | "rest-half"
  | "rest-quarter"
  | "rest-short"
  | "accidental-sharp"
  | "accidental-flat"
  | "accidental-natural"
  | "accidental-double-sharp"
  | "accidental-double-flat"
  | "dot"
  | "flag"
  | "beam"
  | "stem"
  | "tie"
  | "slur"
  | "staff-line"
  | "ledger-line"
  | "clef-g"
  | "clef-f"
  | "clef-c"
  | "clef-percussion"
  | "key-signature-sharp"
  | "key-signature-flat"
  | "key-signature-natural"
  | "time-signature"
  | "segno"
  | "coda"
  | "articulation-staccato"
  | "articulation-staccatissimo"
  | "articulation-accent"
  | "articulation-marcato"
  | "articulation-tenuto"
  | "snap-pizzicato"
  | "open-string"
  | "text-fallback";

export interface GlyphMetrics {
  readonly width: number;
  readonly height: number;
  readonly advance: number;
  readonly baseline: number;
}

export interface GlyphDefinition {
  readonly id: GlyphId;
  readonly name: string;
  readonly provenance: "m-sharing-original";
  readonly metrics: GlyphMetrics;
}

const DEFINITIONS: readonly GlyphDefinition[] = [
  { id: "notehead-filled", name: "M Sharing filled notehead", provenance: "m-sharing-original", metrics: { width: 1.25, height: 0.85, advance: 1.35, baseline: 0.5 } },
  { id: "notehead-open", name: "M Sharing open notehead", provenance: "m-sharing-original", metrics: { width: 1.25, height: 0.85, advance: 1.35, baseline: 0.5 } },
  { id: "notehead-whole", name: "M Sharing whole notehead", provenance: "m-sharing-original", metrics: { width: 1.5, height: 0.9, advance: 1.6, baseline: 0.5 } },
  { id: "notehead-x", name: "M Sharing x percussion notehead", provenance: "m-sharing-original", metrics: { width: 1.25, height: 0.95, advance: 1.35, baseline: 0.5 } },
  { id: "notehead-diamond", name: "M Sharing diamond percussion notehead", provenance: "m-sharing-original", metrics: { width: 1.1, height: 1.1, advance: 1.25, baseline: 0.5 } },
  { id: "notehead-triangle", name: "M Sharing triangle percussion notehead", provenance: "m-sharing-original", metrics: { width: 1.25, height: 1.1, advance: 1.35, baseline: 0.5 } },
  { id: "notehead-square", name: "M Sharing square percussion notehead", provenance: "m-sharing-original", metrics: { width: 1.1, height: 1.1, advance: 1.25, baseline: 0.5 } },
  { id: "grace-slash", name: "M Sharing grace-note slash", provenance: "m-sharing-original", metrics: { width: 0.9, height: 0.9, advance: 0.9, baseline: 0.5 } },
  { id: "rest-whole", name: "M Sharing whole rest", provenance: "m-sharing-original", metrics: { width: 1.2, height: 0.55, advance: 1.4, baseline: 0.5 } },
  { id: "rest-half", name: "M Sharing half rest", provenance: "m-sharing-original", metrics: { width: 1.2, height: 0.55, advance: 1.4, baseline: 0.5 } },
  { id: "rest-quarter", name: "M Sharing quarter rest", provenance: "m-sharing-original", metrics: { width: 0.9, height: 0.75, advance: 1.1, baseline: 0.5 } },
  { id: "rest-short", name: "M Sharing short rest", provenance: "m-sharing-original", metrics: { width: 0.9, height: 0.75, advance: 1.1, baseline: 0.5 } },
  { id: "accidental-sharp", name: "M Sharing sharp", provenance: "m-sharing-original", metrics: { width: 0.65, height: 1.1, advance: 0.8, baseline: 0.5 } },
  { id: "accidental-flat", name: "M Sharing flat", provenance: "m-sharing-original", metrics: { width: 0.65, height: 1.1, advance: 0.8, baseline: 0.5 } },
  { id: "accidental-natural", name: "M Sharing natural", provenance: "m-sharing-original", metrics: { width: 0.65, height: 1.1, advance: 0.8, baseline: 0.5 } },
  { id: "accidental-double-sharp", name: "M Sharing double sharp", provenance: "m-sharing-original", metrics: { width: 0.8, height: 1.1, advance: 0.95, baseline: 0.5 } },
  { id: "accidental-double-flat", name: "M Sharing double flat", provenance: "m-sharing-original", metrics: { width: 0.8, height: 1.1, advance: 0.95, baseline: 0.5 } },
  { id: "dot", name: "M Sharing augmentation dot", provenance: "m-sharing-original", metrics: { width: 0.36, height: 0.36, advance: 0.5, baseline: 0.5 } },
  { id: "flag", name: "M Sharing rhythmic flag", provenance: "m-sharing-original", metrics: { width: 0.85, height: 2.05, advance: 0.9, baseline: 0.5 } },
  { id: "beam", name: "M Sharing beam", provenance: "m-sharing-original", metrics: { width: 1, height: 0.35, advance: 1, baseline: 0.5 } },
  { id: "stem", name: "M Sharing stem", provenance: "m-sharing-original", metrics: { width: 0.12, height: 3.5, advance: 0.12, baseline: 0.5 } },
  { id: "tie", name: "M Sharing tie", provenance: "m-sharing-original", metrics: { width: 1, height: 0.5, advance: 1, baseline: 0.5 } },
  { id: "slur", name: "M Sharing slur", provenance: "m-sharing-original", metrics: { width: 1, height: 1.2, advance: 1, baseline: 0.5 } },
  { id: "staff-line", name: "M Sharing staff line", provenance: "m-sharing-original", metrics: { width: 1, height: 0.1, advance: 1, baseline: 0.5 } },
  { id: "ledger-line", name: "M Sharing ledger line", provenance: "m-sharing-original", metrics: { width: 1.6, height: 0.1, advance: 1.6, baseline: 0.5 } },
  { id: "clef-g", name: "M Sharing G clef", provenance: "m-sharing-original", metrics: { width: 2.2, height: 4.2, advance: 2.5, baseline: 0.5 } },
  { id: "clef-f", name: "M Sharing F clef", provenance: "m-sharing-original", metrics: { width: 2, height: 2.8, advance: 2.3, baseline: 0.5 } },
  { id: "clef-c", name: "M Sharing C clef", provenance: "m-sharing-original", metrics: { width: 2, height: 2.6, advance: 2.3, baseline: 0.5 } },
  { id: "clef-percussion", name: "M Sharing percussion clef", provenance: "m-sharing-original", metrics: { width: 1.8, height: 3.2, advance: 2, baseline: 0.5 } },
  { id: "key-signature-sharp", name: "M Sharing key-signature sharp", provenance: "m-sharing-original", metrics: { width: 0.65, height: 1.1, advance: 0.8, baseline: 0.5 } },
  { id: "key-signature-flat", name: "M Sharing key-signature flat", provenance: "m-sharing-original", metrics: { width: 0.65, height: 1.1, advance: 0.8, baseline: 0.5 } },
  { id: "key-signature-natural", name: "M Sharing key-signature natural", provenance: "m-sharing-original", metrics: { width: 0.65, height: 1.1, advance: 0.8, baseline: 0.5 } },
  { id: "time-signature", name: "M Sharing time signature", provenance: "m-sharing-original", metrics: { width: 1.1, height: 2, advance: 1.3, baseline: 0.5 } },
  { id: "segno", name: "M Sharing segno navigation mark", provenance: "m-sharing-original", metrics: { width: 1.4, height: 2.2, advance: 1.6, baseline: 0.5 } },
  { id: "coda", name: "M Sharing coda navigation mark", provenance: "m-sharing-original", metrics: { width: 1.8, height: 1.8, advance: 2, baseline: 0.5 } },
  { id: "articulation-staccato", name: "M Sharing staccato articulation", provenance: "m-sharing-original", metrics: { width: 0.55, height: 0.55, advance: 0.7, baseline: 0.5 } },
  { id: "articulation-staccatissimo", name: "M Sharing staccatissimo articulation", provenance: "m-sharing-original", metrics: { width: 0.7, height: 0.8, advance: 0.85, baseline: 0.5 } },
  { id: "articulation-accent", name: "M Sharing accent articulation", provenance: "m-sharing-original", metrics: { width: 1, height: 0.8, advance: 1.1, baseline: 0.5 } },
  { id: "articulation-marcato", name: "M Sharing marcato articulation", provenance: "m-sharing-original", metrics: { width: 1, height: 0.9, advance: 1.1, baseline: 0.5 } },
  { id: "articulation-tenuto", name: "M Sharing tenuto articulation", provenance: "m-sharing-original", metrics: { width: 1, height: 0.35, advance: 1.1, baseline: 0.5 } },
  { id: "snap-pizzicato", name: "M Sharing snap-pizzicato string technique", provenance: "m-sharing-original", metrics: { width: 0.7, height: 0.7, advance: 0.8, baseline: 0.5 } },
  { id: "open-string", name: "M Sharing open-string symbol", provenance: "m-sharing-original", metrics: { width: 0.7, height: 0.7, advance: 0.8, baseline: 0.5 } },
  { id: "text-fallback", name: "M Sharing text fallback", provenance: "m-sharing-original", metrics: { width: 1, height: 1, advance: 1, baseline: 0.8 } },
];

const CATALOG = new Map(DEFINITIONS.map((definition) => [definition.id, definition] as const));

export const GLYPH_CATALOG_VERSION = "phase-7-v4" as const;

export function glyphDefinition(id: GlyphId): GlyphDefinition {
  const definition = CATALOG.get(id);
  if (definition === undefined) throw new Error(`Unknown glyph: ${id}`);
  return definition;
}

export function glyphCatalog(): readonly GlyphDefinition[] {
  return DEFINITIONS;
}

export function glyphIdForAccidental(alter: number): GlyphId | undefined {
  if (alter === 1) return "accidental-sharp";
  if (alter === -1) return "accidental-flat";
  if (alter === 0) return "accidental-natural";
  if (alter === 2) return "accidental-double-sharp";
  if (alter === -2) return "accidental-double-flat";
  return undefined;
}

export function articulationGlyphId(value: string): GlyphId | undefined {
  if (value === "staccato") return "articulation-staccato";
  if (value === "staccatissimo") return "articulation-staccatissimo";
  if (value === "accent") return "articulation-accent";
  if (value === "strong-accent" || value === "marcato") return "articulation-marcato";
  if (value === "tenuto") return "articulation-tenuto";
  return undefined;
}
