# Real-score corpus

These files are interoperability fixtures for `test/real-score-corpus.test.mjs`.
The test reads every file, validates it, lays it out, renders SVG and builds a
playback timeline. A file is not rewritten to hide a reader or layout failure.

## Sources and licences

- `musescore/*.mscx` and `musicxml/*.musicxml` / `*.mxl` come from
  [OpenScore Lieder](https://github.com/OpenScore/Lieder), which releases its
  scores under CC0 1.0. The works themselves are public domain. The plain
  `.musicxml` files were extracted from the corresponding `.mxl` packages.
- `guitarpro/*` come from the [alphaTab](https://github.com/CoderLine/alphaTab)
  test-data and public sample files. alphaTab is MPL-2.0; these files are used
  only as reader fixture data and are not part of the engine runtime or build.

## Coverage

- **MuseScore 3/4:** Lieder with lyrics, grand staves, slurs, dynamics, tempo,
  key changes and multiple voices.
- **MusicXML:** uncompressed and compressed (`.mxl`) scores from the same
  public-domain corpus.
- **Guitar Pro:** GP3, GP4, GP5, GP6 BCFZ `.gpx`, GP7 and GP8 ZIP `.gp`
  packages, covering tuplets, slides, bends, chords, percussion, multi-track
  scores and a Bach prelude.

## Adding a file

Keep files small, name them by content, keep their source and licence in this
README, and run:

```sh
npm run build
node --test test/real-score-corpus.test.mjs
```
