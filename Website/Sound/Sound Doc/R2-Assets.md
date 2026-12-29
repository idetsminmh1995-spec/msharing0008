# Historical SoundFont R2 assets

> **Historical record — not the current delivery manifest.** The Sound Engine no longer uses this R2 registry or its direct public URLs. Current delivery uses `Website/Sound/Sound Engine/assets/soundfonts/manifest.json` and `RepoSoundFontLoader`. The R2 objects are retained as historical deployment evidence and were not deleted or modified by the repository migration.

Verified 2026-12-03 UTC in bucket `msharing0008` under the requested `SoundEngine/` structure. The source files were downloaded from the official sources, checked locally, uploaded through a temporary authenticated R2 multipart transfer Worker, read back through the managed public domain, and the temporary Worker/local HTTP server were removed after verification.

| Model | Object key | Source | Bytes | SHA-256 | R2 ETag |
|---|---|---|---:|---|---|
| 1 — MuseScore General SF2 | `SoundEngine/Model 1/MuseScore_General.sf2` | [official OSUOSL mirror](https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf2) | 215,614,036 | `ee51d2c4b1525e70f19a45909c4fd7a2e26d91d115fa89dbf5a6bc413d8b9bf3` | `305a8e5c421d419bf369236d5f8952c6-26` |
| 2 — FluidR3 GM | `SoundEngine/Model 2/FluidR3_GM.sf2` | [Piano Booster release v3.1](https://github.com/pianobooster/fluid-soundfont/releases/tag/v3.1) | 148,398,306 | `74594e8f4250680adf590507a306655a299935343583256f3b722c48a1bc1cb0` | `f12e3aa29661dd2b9219f505672cc325-18` |
| 3 — MuseScore MS Basic | `SoundEngine/Model 3/MS Basic.sf3` | [MuseScore deprecated_master sound directory](https://github.com/musescore/MuseScore/tree/deprecated_master/share/sound) | 51,278,610 | `5ea2375e8bd7d8e71def1036978c1621e85b66934169b6a2744b27b9b3c2d99c` | `ebaef940876acac8ba8d16d59f51d0ba-7` |

Public base URL: `https://pub-0b3068d26b824f80ad0e157d133e1f6c.r2.dev`.

The R2 API list response and HTTP `HEAD` readback both returned `200`, the expected byte count, `audio/x-soundfont`, and the recorded ETag for all three objects. R2 multipart ETags are not SHA-256 values; the local source SHA-256 values above are the provenance checksums.

## Sound Engine JSON manifest

The three model records above are also published as one JSON manifest. The
repository source is `Website/Sound/Sound Engine/r2/SoundEngine/manifest.json`;
upload it unchanged to the R2 key `SoundEngine/manifest.json`.

```json
{
  "version": 1,
  "models": [
    {
      "id": "muse-score-general",
      "displayName": "MuseScore General SF2",
      "format": "sf2",
      "objectKey": "SoundEngine/Model 1/MuseScore_General.sf2",
      "bytes": 215614036,
      "sha256": "ee51d2c4b1525e70f19a45909c4fd7a2e26d91d115fa89dbf5a6bc413d8b9bf3",
      "source": "https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf2",
      "contentType": "audio/x-soundfont"
    }
  ]
}
```

The manifest is the authority for model ids, object keys, byte sizes,
checksums and source records. Regenerate it after changing the registry:

```bash
cd "Website/Sound/Sound Engine"
npm run manifest:write
```

The Worker serves it at `/api/sound-engine` (and
`/api/sound-engine/manifest`) and streams a selected bank at
`/api/sound-engine/asset/{id}`. `/api/sound-engine/inventory` lists the
`SoundEngine/` objects as JSON for upload verification. The Worker reads the
manifest from R2 and does not contain a second copy of the model table.

The public direct URL remains
`https://pub-0b3068d26b824f80ad0e157d133e1f6c.r2.dev/SoundEngine/manifest.json`;
the Worker is optional for hosts that want all R2 reads proxied.
