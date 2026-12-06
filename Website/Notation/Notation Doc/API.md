# M Sharing Notation Engine — Public API

**API version:** `0.3.0`
**Score schema version:** `1`
**Reader version:** `0.1.0`

## One entry point

The package exports everything callers may use from its root. The `exports`
map exposes only `"."`; internal `dist/` paths are not part of the contract.

```js
import {
  PUBLIC_API_VERSION,
  SCORE_SCHEMA_VERSION,
  readMusicFile,
  validateScore,
  serializeScore,
  deserializeScore,
} from "@m-sharing/notation-engine";
```

There is no permission, login, account, or caller check in the API. Any code
that can import the package may call it.

## Reading

```ts
readMusicFile(input: Uint8Array | string, options?: ReadOptions): ReadResult
readMusicXml(text: string, options?: ReadOptions): ReadResult
readMxl(bytes: Uint8Array, options?: ReadOptions): ReadResult
detectMusicFormat(input: Uint8Array | string, options?: ReadOptions): DetectionResult
```

`ReadResult` is plain data:

```ts
interface ReadResult {
  format: "musicxml" | "unknown";
  container: "xml" | "zip" | "unknown";
  readerVersion: string;
  fidelity: "semantic" | "event-timing" | "lossy";
  score?: ScoreDocument;
  diagnostics: readonly Diagnostic[];
  losses: readonly LossReport[];
}
```

- `score` is present when recovery succeeds.
- `diagnostics` carry stable codes and severities.
- `losses` record content that was understood but is not represented.
- The same bytes always produce the same result; input bytes are never modified.

`ReadOptions` sets optional limits (`maxInputBytes`, `maxXmlDepth`,
`maxXmlNodes`, `maxXmlTextBytes`, `maxZipEntries`,
`maxZipUncompressedBytes`, `maxMeasures`, `maxEvents`) and an optional
`filename`. Detection uses content, not the extension.

## Score model

`ScoreDocument` is the canonical score. It contains parts, instruments,
staves, measures, voices, notes, rests, chords, unpitched percussion, ties,
grace notes, clefs, key/time signatures, tempo, directions, harmony,
barlines, repeats, endings, and navigation controls. Pitched notes carry a
written `pitch` and, when needed, a `soundingPitch`.

Exact timing uses reduced fractions of a whole note:

```ts
fraction(1, 6); // a quarter-note triplet
writtenDurationToFraction({ base: 4, tuplet: { actual: 3, normal: 2 } });
```

Builders are exported for hand-authored scores: `makeScore`, `makePart`,
`makeStaff`, `makeMeasure`, `makeVoice`, `makeNote`, `makeRest`, `makeChord`,
`makeUnpitched`, `makeDirection`, `makeBarline`, `makeHarmony` (via
`makeChordSymbol`), `makeTime`, `makeKey`, `makeClef`, `makeTempo`,
`makeAttributes`, `makeInstrument`, `makePitch`, and `makeWrittenDuration`.

## Validation and serialization

```ts
validateScore(score: ScoreDocument): readonly Diagnostic[]
serializeScore(score: ScoreDocument): string
deserializeScore(text: string): DeserializeResult
```

- `validateScore` never modifies the input and returns stable diagnostics for
  duplicate/missing IDs, broken references, bad or mismatched durations,
  measure overflow, voice overlap, invalid values, unmatched ties, and
  ending/repeat/navigation problems.
- `serializeScore` produces deterministic, key-sorted, versioned JSON. It
  throws `ScoreSerializationError` (with the diagnostics) when the score has
  validation errors.
- `deserializeScore` returns `{ score?, diagnostics }`; it reports invalid
  JSON, an unsupported schema version, or an invalid shape without throwing.

## Versioning rules

- **Public API** uses semantic versioning in `PUBLIC_API_VERSION` and the
  package version. A breaking public change increments the major version; a
  backward-compatible addition increments the minor version; a fix increments
  the patch version.
- **Serialized scores** carry `schemaVersion` (`SCORE_SCHEMA_VERSION`, currently
  `1`). A breaking serialized change increments it. `deserializeScore` rejects
  any other version with `UNSUPPORTED_SCHEMA_VERSION`.
- **Reader behavior** has its own `READER_VERSION`. A reader improvement that
  does not break the public API or schema increments it.
- `SCHEMA_VERSION` is the model's exported alias for the same serialized
  schema number.

## Browser build

```text
npm run build:browser
```

writes `dist/browser/notation-engine.js`, a single IIFE bundle that assigns the
global `MSharingNotationEngine`. The core and the bundle use no DOM, `window`,
network, audio, or host objects. The build is generated, not committed; the
verification suite loads it in a VM without browser globals and reads both
plain MusicXML and `.mxl`.

## Dependencies

- `fflate` `0.8.3` — MIT, runtime DEFLATE decoder for `.mxl`.
- `esbuild` `0.28.2` — MIT, development-only browser bundler.

No font, network, audio, or UI dependency is part of the core.
