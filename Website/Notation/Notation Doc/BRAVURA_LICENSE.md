# Bravura 1.482 license and provenance

Bravura is the pinned music font for the Notation Engine. The original font and
its metadata are committed under `Website/Notation/Notation Engine/third_party/bravura/`.
The engine uses a generated, bounded SVG-path extraction of selected outlines;
it never loads or parses the font at runtime.

## Pinned sources

- **Bravura version:** 1.482
- **Bravura release:** https://github.com/steinbergmedia/bravura/releases/tag/bravura-1.482
- **Downloaded:** 2026-12-07
- **SMuFL glyphnames metadata:** commit `7704220a5ff4c06d9a487994a552ddb5acfbf145`
  from https://github.com/w3c/smufl (downloaded 2026-12-07)
- **Conversion tool:** `opentype.js` 2.0.0, MIT license, development dependency only
- **Checksums:** `third_party/bravura/SOURCE.json` records SHA-256 for every
  pinned file; `npm run glyphs:check` re-checks them and re-runs the conversion.

## License and notices

- **License:** SIL Open Font License 1.1.
- **Copyright:** Copyright © 2015, Steinberg Media Technologies GmbH
  (http://www.steinberg.net/), with Reserved Font Name "Bravura".
- **Exact license text:** `Website/Notation/Notation Doc/BRAVURA-OFL-1.1.txt`.
- **Font log and notices:** `Website/Notation/Notation Doc/BRAVURA-FONTLOG.txt`.
- **Local notice:** `third_party/bravura/NOTICE.txt`.

## What is used

- The original `Bravura.otf`, `Bravura.json`, `OFL.txt`, `FONTLOG.txt`, and
  `OFL-FAQ.txt` are retained unchanged under `third_party/bravura/`.
- `scripts/convert-bravura.mjs` selects a bounded set of SMuFL glyph names,
  reads their outlines from the pinned OTF, and serializes them as SVG path data
  in staff spaces. The outline geometry is not redrawn or reshaped; the
  conversion applies the SMuFL staff-space scale and the y-axis orientation used
  by the engine. Bounds, advances, and anchors come from Bravura's SMuFL
  metadata.
- The generated data is `src/geometry/bravura-data.ts`. It is committed and
  verified byte-for-byte against a fresh conversion.

## Subsetting and Reserved Font Name

This project uses a subset of Bravura's glyphs for Phase 6. The SIL Open Font
License permits subsetting and modification when its conditions are met. The
original font and its notices are retained; the subset is distributed as
generated path data attributed to Bravura, not as a font renamed to "Bravura".
No modified font binary is distributed under the Reserved Font Name. This is a
project provenance record, not legal advice; the exact license text controls.

## Network and runtime boundary

The conversion and verification read only local files under
`third_party/bravura/`. Build, tests, and the shipped engine make no network
request for Bravura or SMuFL. The source URLs above are provenance records; the
engine source and tests contain no remote reference.
