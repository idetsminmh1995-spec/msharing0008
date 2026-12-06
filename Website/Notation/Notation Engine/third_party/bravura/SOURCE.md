# Pinned notation font and metadata provenance

This directory holds the single third-party notation asset the engine uses. It is
downloaded once by a maintainer, committed to the repository, and never fetched
at runtime or build time.

## Font

- Name: Bravura
- Version: 1.482
- Source: https://github.com/steinbergmedia/bravura, tag `bravura-1.482`
- Files: `redist/otf/Bravura.otf`, `redist/Bravura.json`, `redist/OFL.txt`, `redist/FONTLOG.txt`
- Copyright: Copyright © 2015, Steinberg Media Technologies GmbH (http://www.steinberg.net/), with Reserved Font Name "Bravura".
- License: SIL Open Font License, Version 1.1 (`OFL.txt`). The outlines are stored unmodified; the build only converts units and serializes a bounded subset of glyph outlines to SVG path data.

## SMuFL metadata

- Standard: SMuFL (Standard Music Font Layout), https://www.w3.org/community/smufl/
- File: `glyphnames.json` (SMuFL glyph name to Unicode codepoint map)
- Source: https://raw.githubusercontent.com/w3c/smufl/gh-pages/metadata/glyphnames.json

## Download record

- Downloaded: 2026-12-06
- Pinned by SHA-256 of every committed file below.

## SHA-256 checksums

```text
sha256  Bravura.otf     cdf0f893ee1fdb64b7f6713d71ee0dcfc349c0ac01429a8e451b01a9e79f5f3b
sha256  Bravura.json    489fb4d734fc0b72a3cc601b50ebdf0bf8c57802ab9893e52ce030b86bf2ce11
sha256  FONTLOG.txt     ead28a670d1429aebc3350c52bc13a479b5912726cd42bd1e9edd367076ccd22
sha256  OFL.txt         c24929be7028026a65ee8894da1e3c36d2a4ccce0548d9ba8ba64509f46319ee
sha256  glyphnames.json ce00a47327423eabe9e6219a63667989fda54ec0d9da33165c96d54538640061
```

`tools/bravura-check.mjs` verifies these checksums and re-runs the conversion
during `npm run verify`.
