# Stale public notation bundle

`Website/Web/Web/notation-engine-public.js` is outside this task's edit scope.
The hard rule for this workspace says not to rebuild it without asking, so this
pass measured it and left it untouched.

Measured 2026-12-06 from `Website/`:

| File | Bytes | SHA-256 | Last commit |
| --- | ---: | --- | --- |
| `Web/Web/notation-engine-public.js` | 1,963,961 | `77093010567e18bf046ae30ead93c145600be45a10e6c88bbe905b3c6f2705af` | `37a8ee11` 2026-12-18 "Fix drum playback to use GM drum lanes" |
| `Notation/Notation Engine/dist/browser/notation-engine.js` | 2,024,113 | `1f8f46f6cc553fea10a11a28dbe859665a49bcbe6c00706caff0832a48317bd9` | built from `3cac26c6` 2026-12-25 |

`cmp -l` reports 1,260,524 differing bytes and the first difference at byte
628,049. The public file is therefore older than the engine source in this
checkout, not merely a differently formatted copy.

The generator is `npm run build:browser` (`scripts/build-browser.mjs`), which
copies `dist/browser/notation-engine.js` to `Web/Web/notation-engine-public.js`.
It was not run here because the workspace rule requires asking first. To refresh
the public copy, run that command and then re-check the two hashes above.
