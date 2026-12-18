# Public API example

Run from `Website/Notation/Notation Engine/` after `npm run build`:

```sh
npm run example
```

`public-api.mjs` uses only the documented public API: builders, validation,
serialization, layout, playback and MusicXML export. It prints a small JSON
summary and exits non-zero on an exception.
