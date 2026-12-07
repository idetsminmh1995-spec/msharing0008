# Dependencies and provenance

Runtime dependencies are deliberately small. Every external package or asset is
recorded here with its license. This is a project provenance record, not legal
advice.

| Component | Version | Role | License | Source |
|---|---|---|---|---|
| `fflate` | 0.8.3 | Runtime ZIP inflate for `.mxl` and `.mscz` | MIT | npm registry |
| `esbuild` | 0.28.2 | Development browser bundle | MIT | npm registry |
| `opentype.js` | 2.0.0 | Development Bravura outline conversion | MIT | npm registry |
| `typescript` | 5.7.2 | Development typecheck and build | Apache-2.0 | npm registry |
| `@types/node` | 22.10.2 | Development Node type declarations | MIT | npm registry |
| Bravura | 1.482 | Music font outlines and SMuFL metadata | SIL OFL 1.1 | `third_party/bravura/`, recorded in `BRAVURA_LICENSE.md` |

## Review notes

- No GPL, AGPL, or LGPL dependency is used.
- Bravura is converted locally; the original font and notices are retained. See
  `BRAVURA_LICENSE.md` and `third_party/bravura/SOURCE.json`.
- No MuseScore source code, tests, templates, or score fixtures are copied. The
  MuseScore reader parses the file format directly.
- The package has one public entry point. `files` publishes `dist/` only; source,
  tests, scripts, and third-party font files stay out of the npm package.
- `package-lock.json` is committed. The reproducible install command is
  `npm ci`, followed by `npm run verify`.

## Reproduction

```bash
npm ci
npm run verify
npm run bench
npm run release:check
```

`npm run verify` includes lint/style, typecheck, build, Bravura checks, the full
test suite, and the release check. `npm run bench` writes the measured results
to `PERFORMANCE.md`.
