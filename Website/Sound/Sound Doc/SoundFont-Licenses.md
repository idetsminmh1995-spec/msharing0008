# SoundFont Licenses and Attribution

**Updated:** 2026-12-29
**Scope:** SoundFont assets currently committed/tracked for the Sound Engine

## Verified asset

| Asset | Local path | Version | License | Copyright/attribution | Source | SHA-256 | Bytes |
|---|---|---|---|---|---|---|---:|
| MuseScore General SF2 | `Website/Sound/Sound Engine/assets/soundfonts/MuseScore_General/MuseScore_General.sf2` | `0.2.0` (`VERSION`) | MIT License, as stated in the shipped license sidecar | FluidR3: Frank Wen; mono conversion: Michael Cowgill; MuseScore adaptation: S. Christian Collins; Temple Blocks: Ethan Winer; Drumline Cymbals: Michael Schorsch | Official mirror: <https://download.musescore.com/pub/musescore/soundfont/MuseScore_General/> | `ee51d2c4b1525e70f19a45909c4fd7a2e26d91d115fa89dbf5a6bc413d8b9bf3` | 215,614,036 |

## Required files kept next to the asset

The repository keeps the source-provided evidence beside the SoundFont:

- `MuseScore_General_License.md`
- `MuseScore_General_Readme.md`
- `MuseScore_General_Changelog.md`
- `MuseScore_General_Sample_Sources.csv`
- `VERSION`

The license sidecar states that `MuseScore_General.sf2` is shared under the MIT license, requires the copyright and acknowledgement notices above to be included in derivative works, and includes the FluidR3 MIT notice and permission text for reference.

## Reproduction evidence

The file was downloaded from the official OSU Open Source Lab mirror listed above on 2026-12-29. The measured file size and SHA-256 exactly match the existing Sound Engine manifest entry:

```text
bytes:  215614036
sha256: ee51d2c4b1525e70f19a45909c4fd7a2e26d91d115fa89dbf5a6bc413d8b9bf3
```

## Not yet verified

FluidR3 GM and MS Basic remain manifest-only declarations in the current repository. They were not downloaded or added by this change because their exact source-provided license evidence and the approved deployment choice have not been recorded in this repository. They must not be added until their license/readme/notice evidence is independently verified.
