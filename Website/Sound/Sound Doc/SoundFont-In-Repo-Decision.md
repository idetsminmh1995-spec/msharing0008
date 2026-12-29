# SoundFont in Repository — Stage 1 Inventory and Decision Note

**Date:** 2026-12-29
**Branch:** `main`
**HEAD inspected:** `53c95e49` (`feat(notation): complete single engine migration`)
**Stage:** 1 — inventory and decision note
**Status:** Blocked pending owner-supplied SoundFont files and license evidence

## 1. Scope and safety decision

This is a read-only inventory and decision note. No SoundFont was downloaded, copied, uploaded, deleted, or redistributed. No R2 object was changed. No Sound Engine loader, Web caller, manifest, public bundle, or generated browser artifact was changed.

The current repository does **not** contain any `.sf2` or `.sf3` file. It also contains no SoundFont license, notice, or provenance sidecar that can be used to verify redistribution rights. Therefore this note does not assert that any declared SoundFont license permits repository distribution. The owner must provide the exact file path/branch and the license/readme/notice shipped with each asset before Stage 1 can be treated as unblocked.

## 2. Repository inventory

### SoundFont bytes

| Model | Manifest path/object key | Declared format | Declared bytes | Approx. MiB | File present in `main` | SHA-256 in manifest | License verified |
|---|---|---:|---:|---:|---|---|---|
| MuseScore General SF2 | `SoundEngine/Model 1/MuseScore_General.sf2` | `.sf2` | 215,614,036 | 205.7 | No | `ee51d2c4b1525e70f19a45909c4fd7a2e26d91d115fa89dbf5a6bc413d8b9bf3` | No |
| FluidR3 GM | `SoundEngine/Model 2/FluidR3_GM.sf2` | `.sf2` | 148,398,306 | 141.5 | No | `74594e8f4250680adf590507a306655a299935343583256f3b722c48a1bc1cb0` | No |
| MuseScore MS Basic | `SoundEngine/Model 3/MS Basic.sf3` | `.sf3` | 51,278,610 | 48.9 | No | `5ea2375e8bd7d8e71def1036978c1621e85b66934169b6a2744b27b9b3c2d99c` | No |

The only tracked SoundFont-related asset in the current repository is the JSON manifest:

```text
Website/Sound/Sound Engine/r2/SoundEngine/manifest.json
```

The manifest records declared source URLs, sizes, hashes, and R2 object keys, but it is not proof that the corresponding bytes or redistribution license are present.

### Git and LFS state

- `.gitattributes` is absent in the inspected repository root.
- `git lfs ls-files` reports no tracked LFS files.
- No SoundFont pointer file exists.
- Current repository worktree is approximately 64 MB; `.git` is approximately 97 MB, with a 96.53 MiB Git pack.
- No SoundFont bytes are included in those figures.

## 3. License and provenance status

The manifest declares these source references:

| Model | Declared source URL | Exact license name | Copyright holder | Version | Verification status |
|---|---|---|---|---|---|
| MuseScore General SF2 | `https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf2` | Not present in repository | Not present in repository | Manifest does not state an asset version | Blocked; do not guess |
| FluidR3 GM | `https://github.com/pianobooster/fluid-soundfont/releases/tag/v3.1` | Not present in repository | Not present in repository | `v3.1` is declared in the URL only | Blocked; do not guess |
| MuseScore MS Basic | `https://github.com/musescore/MuseScore/tree/deprecated_master/share/sound` | Not present in repository | Not present in repository | Manifest does not state an asset version | Blocked; do not guess |

`Website/Sound/Sound Doc/SoundFont-Licenses.md` was **not** created because the required license text and exact rights evidence are absent. Creating a license table with inferred values would violate the Stage 1 instruction not to guess.

## 4. Current loading path

| Symbol/path | Current location | Current behavior | Change needed in Stage 2 |
|---|---|---|---|
| `R2_PUBLIC_BASE` | `Website/Sound/Sound Engine/src/index.ts:17` | Uses the public `r2.dev` base URL | Replace with a same-origin/repository asset base only after asset/deployment decision |
| `SOUND_ENGINE_MANIFEST_URL` | `src/index.ts:18` | Fetches `SoundEngine/manifest.json` from the R2 public base | Replace with a repository/same-origin manifest URL |
| `SOUND_FONT_MODELS` | `src/index.ts:38-69` | Hard-codes three models with R2 object keys, byte sizes, and hashes | Derive from the repository manifest and remove `objectKey`/R2 fields |
| `loadSoundFontManifest()` | `src/index.ts:133-138` | Fetches and validates the manifest over a supplied URL | Keep validation; point it to the same-origin manifest |
| `R2SoundFontLoader` | `src/index.ts:158-183` | Fetches the model URL and validates response status and byte count; it does not currently verify SHA-256 | Replace with a same-origin loader with progress, abort, and SHA-256 integrity verification |
| `r2/SoundEngine/manifest.json` | `Website/Sound/Sound Engine/r2/SoundEngine/manifest.json` | Source manifest for the R2 model registry | Replace with a repository manifest after asset path and license are approved |
| `notation-editor.js` import | `Website/Web/Web/notation-editor.js:1-6` | Imports `R2SoundFontLoader` and the model registry from the bundled Sound Engine | Use the new loader after Stage 2; preserve the visible loading/error states |
| `loadSound()` | `notation-editor.js:1370-1407` | Creates the audio context/backend lazily, loads the selected model, and shows status/error text | Keep lazy loading and status behavior; add progress and integrity errors |
| `scheduleSoundPreload()` | `notation-editor.js:1415-1422` | Schedules `ms-basic` preload 1.2 seconds after a score with notes is rendered unless `saveData` is enabled | Reconcile with the requested rule that no large asset is fetched until playback or an explicit load control |
| `ensurePlaybackSound()` / `handleTransport()` | `notation-editor.js:1640-1679` | Loads `ms-basic` when Play is requested and then starts playback | Keep this as an allowed user-initiated load path |
| `drum-studio.js` | `Website/Web/Web/drum-studio.js:1-4,647-662` | Creates `R2SoundFontLoader` for the selected model and SpessaSynth backend | Switch to same-origin loader in Stage 2 |
| browser device check | `Website/Web/Web/device-audio-check.js:1,92` | Uses `R2SoundFontLoader` for explicit audio checks | Switch to same-origin loader in Stage 2 |
| Sound Engine smoke tooling | `Website/Sound/Sound Engine/tools/browser-smoke.mjs:77-79` | Instantiates `R2SoundFontLoader` for opt-in browser checks | Update only after Stage 2 approval |

The current UI already exposes the model size before loading and reports loading/failure state. The current Editor code also has a delayed preload path (`scheduleSoundPreload`) that can fetch `ms-basic` after a score renders. The requested future rule is stricter: no large SoundFont fetch before explicit playback or an explicit load action. This behavior must not be changed in Stage 1.

## 5. Hosting and repository limit measurements

### GitHub

GitHub's current repository limits documentation states that a regular Git object has a hard-enforced 100 MB limit. Therefore:

| Declared asset | Regular Git object | Git LFS per-file limit | Result |
|---|---:|---:|---|
| MuseScore General SF2 — 215,614,036 bytes | Does not fit | Fits GitHub Free's 2 GB per-file limit | LFS required if GitHub-hosted |
| FluidR3 GM — 148,398,306 bytes | Does not fit | Fits GitHub Free's 2 GB per-file limit | LFS required if GitHub-hosted |
| MS Basic — 51,278,610 bytes | Fits hard 100 MB limit, but exceeds GitHub's 1 MB recommended limit | Fits | Regular Git technically fits; LFS is preferable for a large binary |

GitHub's documented included Git LFS allowance is 10 GiB storage and 10 GiB bandwidth for GitHub Free/Pro. The three declared assets total 415,290,952 bytes (approximately 386.6 MiB), before history and repeated versions. Actual account quota and billing settings were not accessible in this read-only workspace.

### Cloudflare Pages and Workers Static Assets

Official Cloudflare documentation currently states a **25 MiB maximum for one Pages site asset** and a **25 MiB maximum for one Workers Static Asset**, on both Free and Paid tables.

| Declared asset | Size in MiB | Pages static asset (25 MiB) | Workers Static Asset (25 MiB) |
|---|---:|---|---|
| MuseScore General SF2 | 205.7 | Does not fit | Does not fit |
| FluidR3 GM | 141.5 | Does not fit | Does not fit |
| MS Basic SF3 | 48.9 | Does not fit | Does not fit |

Conclusion: none of the three declared files can be served as a normal Cloudflare Pages or Workers Static Asset at the declared size. A Worker route backed by a static asset bundle therefore does not solve the current size problem. This is a deployment constraint, not a license decision.

## 6. Delivery options

### Option A — Commit/LFS and serve as a static site asset

- **Current fit:** Git LFS can hold all three declared files per-file, but Cloudflare Pages/Workers static asset delivery cannot serve any of them at the declared sizes.
- **Cache:** Would require immutable, versioned filenames and long-lived cache headers.
- **Mobile first-load cost:** Approximately 205.7 MiB for MuseScore General, 141.5 MiB for FluidR3, or 48.9 MiB for MS Basic before decode; this is a substantial user-visible cost.
- **Offline/service worker:** Could cache after a successful download, but initial cache population remains large and storage availability varies by device.
- **Failure/rollback:** Static deployment rollback is straightforward only if the hosting platform accepts the file; it currently does not as a static asset.
- **Decision:** Does not fit the current Cloudflare static-asset limit. Not recommended without a different deployment target or approved file transformation.

### Option B — Commit/LFS and serve through a Worker route from the repository build artifact

- **Current fit:** GitHub LFS can store the bytes, but placing them in a Cloudflare Worker static-asset build artifact still encounters the 25 MiB static asset limit. A custom streaming/proxy architecture would be a new hosting design, not a normal repository static asset.
- **Cache:** The route would need immutable versioned URLs, correct `Content-Length`, range/cache policy, and cache headers; this has not been implemented or measured.
- **Mobile first-load cost:** Same as the selected file's declared size; a Worker route does not reduce download cost.
- **Offline/service worker:** Possible after download, but requires explicit client caching policy and quota handling.
- **Failure/rollback:** Route and asset versions would need coordinated rollback; no such artifact pipeline exists in current main.
- **Decision:** Not a valid static-asset solution under the current Cloudflare limit. Requires owner approval for a separate streaming/object-delivery architecture.

### Option C — Keep only a smaller `.sf3` in the repository and leave large `.sf2` files out

- **Current fit:** The declared MS Basic SF3 is 48.9 MiB, so it still exceeds the 25 MiB Cloudflare Pages/Workers static-asset limit. It would fit GitHub LFS per-file limits, but not the current site-static delivery limit.
- **Cache:** Same immutable versioned-file requirement.
- **Mobile first-load cost:** Approximately 48.9 MiB before decode; still significant.
- **Offline/service worker:** Possible after an explicit load, subject to browser storage quota.
- **Failure/rollback:** Simpler than three models, but deployment still cannot use a normal Cloudflare static asset at the declared size.
- **Decision:** Only partially fits the repository goal; it does not fit the stated same-site static delivery target without an additional delivery mechanism.

## 7. Stage 1 conclusion

The repository is currently **not ready for Stage 2**:

1. No SoundFont file is present in `main`, so exact file size and SHA-256 cannot be independently measured from bytes.
2. No license/readme/notice is present, so redistribution rights cannot be verified.
3. No Git LFS configuration exists.
4. All three declared assets exceed the current 25 MiB Cloudflare Pages/Workers static-asset limit.
5. The current loader is R2-specific and the Editor has an existing delayed preload path that must be reconciled with the stricter lazy-loading rule.

**Recommendation:** Do not choose A, B, or C as an implementation decision yet. First provide the owner-supplied SoundFont path/branch and its shipped license evidence, then explicitly choose a delivery target that can serve files larger than 25 MiB. If the requirement remains “GitHub repository bytes served as the same Cloudflare site static assets,” the current declared files do not fit and the requirement must be revised or the asset must be transformed/replaced with a file whose exact license and measured size satisfy the deployment limit.

No license claim, SoundFont copy, R2 deletion, loader change, manifest migration, or browser bundle rebuild is authorized by this Stage 1 note.

## 8. Sources

- Cloudflare Pages limits: <https://developers.cloudflare.com/pages/platform/limits/> — single Pages asset maximum: 25 MiB.
- Cloudflare Workers limits: <https://developers.cloudflare.com/workers/platform/limits/> — individual Static Asset maximum: 25 MiB.
- GitHub repository limits: <https://docs.github.com/en/repositories/creating-and-managing-repositories/repository-limits> — regular Git single-object hard limit: 100 MB; 1 MB recommended maximum.
- Git LFS per-file limits: <https://docs.github.com/repositories/working-with-files/managing-large-files/about-git-large-file-storage> — GitHub Free/Pro maximum file size: 2 GB.
- Git LFS billing and included quota: <https://docs.github.com/billing/managing-billing-for-git-large-file-storage/about-billing-for-git-large-file-storage> — GitHub Free/Pro include 10 GiB storage and 10 GiB bandwidth.

## 9. Asset acquisition update — 2026-12-29

The owner authorized asset discovery and download. MuseScore General SF2 was selected because the official MuseScore/OSU mirror provides the binary and a source-provided license sidecar with explicit MIT terms and attribution requirements.

### Added asset

- `Website/Sound/Sound Engine/assets/soundfonts/MuseScore_General/MuseScore_General.sf2`
- Source: <https://download.musescore.com/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf2>
- Version marker: `0.2.0` from the downloaded `VERSION` file
- Measured bytes: `215,614,036`
- Measured SHA-256: `ee51d2c4b1525e70f19a45909c4fd7a2e26d91d115fa89dbf5a6bc413d8b9bf3`
- Manifest comparison: exact size and hash match
- License: MIT, according to the downloaded `MuseScore_General_License.md`

The source-provided license, readme, changelog, sample-source CSV, and version marker are kept adjacent to the binary. A summary table is in `SoundFont-Licenses.md`.

### Tracking

The `.sf2` asset is tracked with Git LFS. No generated Web bundle was rebuilt. No R2 object was modified or deleted. The R2 loader and current runtime manifest remain unchanged until the Stage 2 loader migration is implemented and tested.

### Updated gate

The asset/license blocker for MuseScore General is resolved. The delivery blocker remains: the asset is approximately 205.7 MiB and exceeds the current 25 MiB Cloudflare Pages/Workers static-asset limit. Stage 2 must therefore use an approved same-origin delivery architecture that can serve large repository/LFS objects, or the deployment requirement must be revised. FluidR3 GM and MS Basic remain unadded until their exact license evidence and delivery decision are verified.

## 10. Stage 2 and Stage 3 completion update — 2026-12-29

The Stage 2 migration is complete and was pushed in commit `f33528f1a955d41a827beabd018248cef9f341e2`. The old R2 manifest and R2 loader were removed from the active Sound Engine path. The repository manifest is now `Website/Sound/Sound Engine/assets/soundfonts/manifest.json`, and the active runtime loader is `RepoSoundFontLoader`.

The loader provides same-origin relative URL resolution, progress callbacks, abort propagation, exact byte-count validation, SHA-256 integrity verification, and named errors for fetch, size, hash, and unknown-model failures. Browser consumers use the generated `sound-engine.js` bundle and no SoundFont fetch occurs during page render.

Stage 3 end-to-end verification was pushed in commit `9cdb170a72a4e9616413e569fe2261aa19e96d4b`. The generated-fixture path proved that a public Notation Engine score/chord reaches `SoundEngine`, is converted into playback events, and is scheduled by the injected backend. The full Sound Engine suite passed 81/81.

The old R2 files under `R2-Assets.md` and earlier sections of this decision note remain historical evidence. They are not the current manifest or runtime source. The current repository asset is the MIT-licensed MuseScore General SF2 file documented in `SoundFont-Licenses.md`.

The remaining blocker is deployment, not asset acquisition or loader implementation: the 215.6 MB Git LFS asset exceeds the 25 MiB Cloudflare Pages/Workers static-asset limit. An approved same-origin large-file delivery architecture is required before production publication. No R2 object was deleted or modified.
