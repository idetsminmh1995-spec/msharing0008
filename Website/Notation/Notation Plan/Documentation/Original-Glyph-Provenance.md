# Original Music Glyph System — W.0 provenance and ownership record

**Status:** W.0 complete for the current Original glyph inventory

**Record revision:** `W.0-r1`
**Creation date recorded for the current inventory:** `2026-11-30`
**Owner:** M Sharing Notation Engine team
**Scope:** `Website/Notation/Notation Engine/src/glyphs/original/` and the notation-engine documentation/tests that govern it

## 1. Scope boundary

W.0 covers only the Original Music Glyph System: glyph definitions, vector geometry, internal identifiers, measured metrics, anchors, notation-to-glyph mapping, SVG glyph rendering, provenance records, and their tests/documentation. The parser, MusicXML model, layout algorithms, playback/timing, SoundFont assets, host video/export code, and unrelated website code are not owned or rewritten by this record. Their dependencies remain subject to their own audits and plan sections.

The source-of-truth path for the current registry is:

- `Website/Notation/Notation Engine/src/glyphs/original/geometry.ts`
- family definitions imported by that registry (`families.ts`, `numerals.ts`, `symbols.ts`, `dynamics.ts`, and `text-symbols.ts`)
- `Website/Notation/Notation Engine/src/glyphs/original/index.ts` for identity, registry, measurement, provider, and SVG output
- `Website/Notation/Notation Engine/src/glyphs/original/mapping.ts` for the parser-facing vocabulary boundary

`Glyph-Inventory.md`, `Glyph-Coverage.md`, and `Glyph-Specimen.svg` are generated evidence, not independent artwork sources.

## 2. Clean-room and ownership rules

The Original system is an independent M Sharing implementation. Its production artwork and geometry are authored as paths in this repository. The implementation does **not** copy, extract, trace, convert, modify, or ship another font's binary, outline, SVG path, screenshot trace, metadata table, glyph metric, anchor coordinate, kerning/positioning data, or other extracted artwork data.

The internal identity is the namespaced `msharing.*` glyph ID. The `OriginalGlyphDefinition` is the authoritative record for category, status, description, advance, anchors, and paths. The registry measures its own paths; it does not import a third-party font to obtain those values.

A third-party notation program's source code, private tables, or implementation is not used. Public notation specifications and public MusicXML/SMuFL vocabulary may be consulted to define interoperable behavior. Such references describe an external format, not the origin of M Sharing artwork; any specification name/version and the affected mapping are recorded in the relevant mapping/support documentation rather than being presented as design provenance.

## 3. SMuFL and public-standard references

A `smuflName` or alias is an interoperability label only. It permits a host or MusicXML-facing code to ask for the notation concept that an internal glyph represents. It is not a codepoint, font character, outline source, metric source, or permission to reproduce a font's artwork. The Original provider intentionally returns an empty character/codepoint for geometry-rendered glyphs.

When a standard name is present, the mapping test verifies that it exists in the repository's SMuFL vocabulary data. A custom M Sharing glyph may have no SMuFL name. The absence of a public name does not make its internal geometry third-party material.

## 4. Per-glyph provenance manifest

`src/glyphs/original/provenance.ts` derives one immutable record from every entry in `ORIGINAL_GLYPH_INVENTORY`. Each record contains:

- `glyphId` — the stable `msharing.*` internal identity;
- `designSource` — the repository-owned geometry registry path;
- `creator` and `creationDate` — the M Sharing ownership record;
- `revision` — the provenance-record revision;
- `provenanceStatus` — `internal-original`;
- `inventoryStatus` — implemented, planned, or unsupported, copied from the actual definition;
- optional `smuflReference` — an interoperability label, never an artwork source.

The manifest is derived rather than hand-copied so adding a glyph cannot silently leave it without a provenance record. `test/unit/original-provenance.test.js` fails if a registry entry is missing, duplicated, externally attributed, or claims a third-party source.

## 5. Proprietary/internal treatment and notices

The M Sharing geometry, internal IDs, registry, mapping implementation, metrics/anchors authored here, and SVG rendering implementation are proprietary/internal project material. They must not be described as artwork supplied by a third-party font. If a later phase retains a third-party runtime font, its binary, metadata, license, and notice remain separately identified as third-party material; W.0 does not erase or relabel those obligations.

This record does not remove Bravura or any other existing dependency. Bravura runtime/build removal is explicitly deferred to W.7 and W.12, after the required coverage and migration evidence. The current `font` source and fallback behavior therefore remain an acknowledged later-phase risk, not a W.0 completion claim.

## 6. Evidence and change control

W.0 evidence is limited to the files listed below and the focused guard test:

- `src/glyphs/original/provenance.ts` — generated per-glyph ownership records;
- `src/glyphs/original/index.ts` — public registry export;
- `test/unit/original-provenance.test.js` — registry/provenance/clean-room guard;
- `Documentation/Glyph-System.md` — architecture link and scope note;
- this document — the human-readable ownership record;
- `PLAN.md` — W.0 checklist and completion record.

No parser, host video/export, SoundFont, paused S2, Bravura asset, or unrelated dependency was changed as part of W.0.
