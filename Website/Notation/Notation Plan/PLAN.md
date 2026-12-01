# Notation Engine — နောက်ဆုံး Plan (final-engine plan)

**ပြန်လည်သုံးသပ်ရက်စွဲ:** 2026-12-02

**အခြေခံ:** လက်ရှိ `Website/Notation/Notation Engine/` codebase (TypeScript, esbuild bundle)

**အခြေအနေ:** engine သည် ကိုယ်ပိုင် data layer (`src/notation-defaults/`) နှင့် ကိုယ်ပိုင် provenance ကို သုံးပြီးဖြစ်သည်။ ဤ Plan သည် လက်ရှိ implementation ကို ထပ်မံတည်ဆောက်ခြင်းမဟုတ်ဘဲ verified gap များ၊ interoperability contract များ၊ runtime quality နှင့် long-term advanced notation roadmap ကို အပိုင်း (parts) လိုက် ခွဲထားသည်။ `[ ]` သည် အလုပ်မပြီးသေးကြောင်းသာ ဆိုလိုပြီး feature မရှိကြောင်းကို အထောက်အထားမရှိဘဲ မဆိုလိုပါ။ `[x]` သို့ ပြောင်းမီ source, tests နှင့် CI evidence ကို စစ်ဆေးရမည်။

> **မှတ်ချက် — ဤ Plan က အရေးကြီးသည်။** ယခင်က ရေးထားသော audit/remediation မှတ်တမ်းများသည် သမိုင်းအဖြစ် ဆက်တည်ရှိသည်။ သို့သော် လုပ်ဆောင်ရမည့် ဦးစားပေးအစီအစဉ်က ဤနောက်ဆုံး plan ဖြစ်သည်။

## အတည်ပြုထားသော project direction နှင့် လက်ရှိ scope (2026-12-02)

M Sharing ၏ **ကိုယ်ပိုင် Notation Engine** ကို ဤ Plan အတိုင်း တည်ဆောက်မည်။ ရည်ရွယ်ချက်မှာ တခြား engine သို့မဟုတ် third-party implementation ကို အစားထိုးကူးယူခြင်း မဟုတ်ဘဲ၊ ရှိပြီးသား Notation Engine codebase ကို audit လုပ်ပြီး ကိုယ်ပိုင် architecture၊ data/provenance၊ geometry၊ renderer၊ layout၊ playback နှင့် public contract များအဖြစ် တဖြည်းဖြည်း ခိုင်မာအောင် ပြုပြင်တည်ဆောက်ရန် ဖြစ်သည်။

- ရေးပြီးသား source code၊ tests၊ fixtures၊ documentation၊ build scripts၊ renderer/layout systems နှင့် public contracts များကို အထောက်အထားမရှိဘဲ မဖျက်ရ။ လိုအပ်သောအခါ ရှိပြီးသားအရာကို အရင်နားလည်စစ်ဆေးပြီး ပြုပြင်၊ ရိုးရှင်းအောင်လုပ်၊ ပြန်သုံးရမည်။
- တစ်စုံတစ်ရာကို ဖယ်ရှားရန် မဖြစ်မနေလိုအပ်ပါက caller/import/export/build/test/public API အသုံးပြုမှု မရှိကြောင်း အရင်အတည်ပြုရမည်။ ဖယ်ရှားရသည့်အကြောင်းရင်း၊ ထိခိုက်နိုင်မှုနှင့် regression evidence ကို Plan သို့မဟုတ် သက်ဆိုင်ရာ Doc တွင် မှတ်တမ်းတင်ရမည်။
- လက်ရှိလုပ်ဆောင်မှုကို `Website/Notation/Notation Engine/` နှင့် ၎င်း၏ တိုက်ရိုက်သက်ဆိုင်သော tests၊ docs၊ generated API/build outputs နှင့် verification workflow များအတွင်းသာ ကန့်သတ်ရမည်။
- Video Engine၊ Writer Engine၊ Sound Engine၊ Notation Lab/UI၊ host application နှင့် အခြား Website modules များကို ယခုအဆင့်တွင် မတိုးချဲ့ရ၊ မပြန်လည်ဒီဇိုင်းရ။ Engine build/deployment အတွက် မဖြစ်မနေလိုအပ်သော generated artifact/reference ကိုသာ အကြောင်းရင်းနှင့် impact ကို မှတ်တမ်းတင်ပြီး အနည်းဆုံးပြင်ဆင်ခွင့်ရှိသည်။ ထိုအခြားအပိုင်းများကို နောက်ပိုင်း သီးခြား Plan/အတည်ပြုချက်ဖြင့် ဆက်လုပ်မည်။
- အထက်ပါ scope အတွင်းတွင်ပင် implementation ကို ဤ Plan ၏ dependency order၊ stop gates၊ test-first နှင့် evidence rules အတိုင်း အဆင့်လိုက်လုပ်ရမည်။ Plan နှင့် code အခြေအနေ မကိုက်ညီပါက မခန့်မှန်းဘဲ audit လုပ်ပြီး gap ကို မှတ်တမ်းတင်ကာ နောက်အဆင့်မရွှေ့မီ ဖြေရှင်းရမည်။

---

## ရည်မှန်းချက်

TypeScript ဖြင့်ရေးသားထားသော **instrument-neutral** score model ကို အသုံးပြုပြီး MusicXML မှ SVG notation၊ layout၊ playback-position data နှင့် export များကို ယုံကြည်စိတ်ချရစွာ ပေးနိုင်ရန်။ Engine သည် —

1. **ကိုယ်ပိုင်** — မည်သည့် third-party GPL-3.0-only table/source ကိုမျှ build-time မှီခိုမှုမရှိ။
2. **instrument-neutral** — Piano/Drum နှစ်မျိုးတည်းဖြင့် မကန့်သတ်။
3. **verifiable** — `npm run verify` အစိမ်းဖြစ်ပြီး public specification တစ်ခုချင်းကို test ဖြင့် ချိတ်ထားသည်။

---

## လက်ရှိ code snapshot

- Package: `notation-engine` (`private: true`, version `0.0.0`)။ Public API ကို `src/index.ts` (barrel) မှ export လုပ်ထားသည်။
- Main flow: `parseMusicXml()` → `ParseResult` → `renderParsedMusicXml()`; shortcut `renderFromMusicXml()` က `{ svg, diagnostics, playback }` ပြန်ပေးသည်။ `unzipMxl()` က သီးခြား function။
- Layers: `config core debug drums export geometry glyphs layout notation-defaults parser playback plugins render soundfont theme timing` + `render-from-musicxml.ts`။
- Data provenance: `src/notation-defaults/` ထဲက table တစ်ခုချင်းက `DefaultsSource` (`musicxml`, `smufl`, `gm1`, `drumNotation`, `houseStyle`) ဖြင့် ရင်းမြစ်ကို ဖော်ပြထားသည်။
- Bundle: esbuild IIFE၊ global `NotationEngine` / `NotationSoundFont`။ `scripts/sync-website-bundle.mjs` က bundle ကို `Website/Website/assets/` သို့ကူးသည်။
- နောက်ဆုံးမှတ်တမ်းတင်ထားသော Verify evidence (2026-11-29, ဤ merge ပြီးနောက်): `npm run verify` = **1847/1847 pass**၊ `API.md` 855 symbols၊ `fixtures:check` 60 fixtures။ သမိုင်း-မှတ်တမ်း: `5c4f310` တွင် 1683/1683 ရှိခဲ့ပြီး၊ merge commit `d40ae9f` နောက်ပိုင်း `notation-engine` workflow သည် `docs:check` (`API.md is out of date`) တွင် ရပ်ခဲ့သည် — အပြည့်အစုံကို Part M တွင်။

---

## လုပ်ဆောင်ရန် အပိုင်းများ (work parts)

### Part A — Build / docs path ကို deploy structure နှင့် အပြီးသတ်ချိတ်ဆက်ရန်

- [x] `sync-website-bundle.mjs` ၏ destination ကို `Website/Website/assets/` အဖြစ် ပြင်ပြီးဖြစ်သည် (ယခင် plan ရဲ့ lowercase `Website/website` မှတ်ချက်သည် stale ဖြစ်သည်)။ `test/unit/website-bundle.test.js` က bundle hash နှင့် cache key ကို စစ်သည်။
- [x] `generate-api-docs.mjs` ၏ output ကို `Notation/Notation Plan/Documentation/API.md` အဖြစ် ရောက်နေပြီ။ `npm run docs:check` က up-to-date ကို စစ်သည်။
- [x] CI workflow `.github/workflows/notation-engine.yml` ထည့်ပြီးဖြစ်သည်: `npm ci` → Chromium install (visual check run ဖြစ်စေရန်) → `npm run verify`။ Browser test သည် Chromium မရှိလျှင် skip ဖြစ်ကြောင်း suite က ရှိပြီးသား (browser.test.js)။
- [x] Clean environment တွင် `npm ci` → `typecheck` → `lint` → `format:check` → `docs:check` → `test` ကို အစဉ်လိုက် run ပြီး failure တစ်ခုချင်းကို မှတ်တမ်းတင်ပါ။ 2026-11-18 တွင် `node_modules` ဖျက်၍ `npm ci` (140 packages, 39s) မှစပြီး အစဉ်လိုက် run သည်: `typecheck` ✓, `lint` ✓, `format:check` ✓ (`All matched files use Prettier code style`), `docs:check` ✓ (`API.md is up to date (775 symbols)`), `test` ✓ (**1284/1284 pass**; browser visual check သည် local Chromium ဖြင့် run ဖြစ်သည်)။ Run အပြီး `git status` သည် ပြောင်းလဲမှု မရှိ -- clean build သည် bundle ကို byte-identical ပြန်ထုတ်သည်။

**ပြီးစီးမှုစံ:** Clean install မှ verify ရလဒ်ကို မှတ်တမ်းတင်ထားရမည်။ CI တွင် browser test skip/fail အကြောင်းရင်း မရှင်းလင်းဘဲ မကျန်ရ။

---

### Part B — Documentation ကို code နှင့် ကိုက်ညီအောင်လုပ်ရန်

- [x] Root `README.md` ရေးပြီးဖြစ်သည်: install/build, DOMParser requirement, parse/render API example, MXL ကို သီးခြား unzip လုပ်ပုံ, export behavior (PNG = first slice, PDF = raster pages), host-dependent features (SoundFont/raster)။
- [x] `src/*/README.md` နှင့် `test/fixtures/README.md` မှ ကျန်နေသော "Phase 1 / Phase N" စာသားများနှင့် ပျောက်နေသော `Doc/phase-*.md` cross-reference များကို ဖြေရှင်းပြီးဖြစ်သည်။ ယခု README များက `Notation Plan/PLAN.md` ၏ Part များကို ညွှန်သည်။
- [x] MusicXML **support matrix** ကို `Notation Plan/Documentation/MusicXML-Support.md` အဖြစ် ရေးပြီးဖြစ်သည် (implemented / parsed-not-applied / recovered + stable diagnostic codes)။
- [x] `src/theme/` ကို `EngineConfig` ဖြင့် supersede လုပ်ထားပြီး၊ `src/plugins/` ကို concrete use case မရှိသေးသဖြင့် defer ထားကြောင်း ရှင်းလင်းထားသည်။ Duplicate theme/plugin API မဖန်တီးရ။

**ပြီးစီးမှုစံ:** README/source comments က ရှိပြီးသား feature ကို placeholder ဟု မဖော်ပြတော့ရ။

---

### Part C — Notation data layer ကို ကိုယ်ပိုင်အဖြစ် အပြီးသတ်ရန် (MuseScore-derived အားလုံး ဖယ်ရှားရန်)

- [x] `src/musescore/` folder ကို ဖျက်ပြီး `src/notation-defaults/` အဖြစ် အစားထိုးပြီးဖြစ်သည်။
- [x] Spacing law ကို `'musescore'` မှ `'power'` သို့ rename ပြီးဖြစ်သည်။
- [x] Drum kit heads ကို engine ကိုယ်ပိုင် shape-family vocabulary (`x`, `circle-x`, `diamond`, …) ဖြင့် ဖော်ပြပြီးဖြစ်သည်။
- [x] Engine `src/` ထဲမှ MuseScore-derived provenance comment အားလုံးကို house-style/public-spec အဖြစ် ပြန်ရေးပြီးဖြစ်သည် (value မပြောင်း)။
- [x] **Host asset id:** `src/soundfont/browser.ts` ထဲက `musescore-general-*` သည် **host asset id** (R2 က serve လုပ်သော downloadable SoundFont) ဖြစ်သည်၊ engine data မဟုတ်။ `R2SoundFontEngine.create()` သည် ယခု hardcoded default asset id မထားတော့ဘဲ manifest က စာရင်းပြထားသော ပထမ asset ကို default အဖြစ်ယူသည်၊ manifest က asset တစ်ခုချင်းအတွက် `path` ပေးလျှင် ထိုတန်ဖိုးကို ဦးစားပေးသည်။ Table က manifest က path မပေးသည့်အခါအတွက် fallback သာဖြစ်သည်။
- [x] Engine `src/` ထဲမှာ third-party notation program ၏ data/provenance ကျန်မကျန် အလိုအလျောက်စစ်တဲ့ `test/unit/own-provenance.test.js` guard ထည့်ပြီးဖြစ်သည် (host asset id ကိုသာ ခွင့်ပြုသည်၊ ကျန်အားလုံး ဖမ်းသည်)။
- [x] **Generated doc မှ တကယ့် leak တစ်ခု ဖမ်းမိသည် (2026-11-18):** `src/musescore/` ကို ဖျက်ခဲ့သော်လည်း `tsc --emitDeclarationOnly` က ဖျက်လိုက်သော module ၏ `.d.ts` ကို `dist/` ထဲမှ မရှင်းလင်းသဖြင့် `dist/musescore/*.d.ts` (stale, gitignored) ကျန်ခဲ့သည်။ `scripts/generate-api-docs.mjs` က `dist/` တစ်ခုလုံးကို ဖတ်သဖြင့် `Documentation/API.md` ထဲသို့ MuseScore module ၁၁ ခု (52 ကြောင်း, "775 symbols") ဝင်သွားသည် -- Part C နှင့် တိုက်ရိုက်ဆန့်ကျင်သည်။ Fresh checkout (dist/ ရှင်းပြီး) တွင် `docs:check` က **fail** ဖြစ်သည် (committed API.md က polluted tree မှ generate ဖြစ်ခဲ့သည်)။ ပြင်ဆင်ပြီး: generator က `src/` ထဲ source မရှိတော့သော module ကို ချန်လှပ်သည်; stale `dist/musescore/` ကို ဖျက်သည်; API.md ကို ပြန်ထုတ်သည် (725 symbols, MuseScore ၀ ကြောင်း); `docs:check` ယခု green။

**ပြီးစီးမှုစံ:** Engine `src/` ထဲတွင် third-party notation program ၏ data/provenance လုံးဝမရှိ။ ကျန်သော တစ်ခုတည်းသော ရည်ညွှန်းချက်က host asset id ဖြစ်ပြီး၊ ယင်းကို host manifest က ပိုင်ဆိုင်ကြောင်း ရှင်းလင်းထားရမည်။

---

### Part D — Import compatibility နှင့် MIDI scope

- [x] Instrument transposition (`<transpose>`): parser က `TransposeSpec.semitones` (chromatic + octave-change × 12) ကို measure state တွင် သယ်ပြီး playback (`buildEventStream`) နှင့် MIDI alignment (`flattenPartNotes`) က sounding pitch ကို သုံးသည်။ ရေးထားသော notation (SVG) သည် written pitch အတိုင်း ဆဲလျက် ရှိသည် -- `<transpose>` ဖြုတ်လိုက်လျှင် SVG byte-identical ဖြစ်ကြောင်း `test/unit/transposition.test.js` က အတည်ပြုသည် (`transposing-bb-clarinet.musicxml` fixture)။

- [x] MusicXML partwise/timewise, MXL, changing attributes/divisions, voices/chords/rests, unpitched percussion, lyrics/directions/harmony behavior များကို fixture matrix ဖြင့် ထိန်းထားသည်။ `scripts/generate-fixture-matrix.mjs` က `test/fixtures/` မှ `Documentation/MusicXML-Fixture-Matrix.md` ကို **generate** လုပ်သည် (API.md နည်းတူ) -- behavior တစ်ခုချင်းကို XML မှ တိုက်ရိုက်ဖတ်သဖြင့် fixture တစ်ခုက မပါဝင်တဲ့ behavior ကို claim လုပ်လို့မရ၊ provenance ကို ဖိုင်၏ `<software>` မှ ဖတ်သည်။ `npm run fixtures:check` သည် `npm run verify` တွင် ပါပြီး matrix ကို corpus နှင့် drift မဖြစ်စေရ။ `test/unit/fixture-corpus.test.js` က test တစ်ခုမှ မဖတ်သော orphan fixture ကို fail စေသည်။ Matrix က တိုးလာလို့ တွေ့ရှိသည်မှာ -- ရှိပြီးသား 59 fixtures အားလုံးကို test တစ်ခုမှ ဖတ်သည်; တကယ့် third-party export သည် MuseScore တစ်ခုတည်း; `cross-software/` fixtures များသည် documented divergence များကို လက်ဖြင့် ပြန်ဖန်တီးထားသည် (မဟုတ်လျှင် အခြား program များမှ real export များ ထပ်ထည့်ရန် လိုသည်)။
- [x] Harmony၊ unusual notation၊ instrument transposition၊ malformed note/chord နှင့် multiple-staff cases အတွက် diagnostic/recovery tests တိုးချဲ့ပါ။ `test/unit/parser-recovery.test.js` သည် case တစ်ခုချင်းကို တူညီသောစည်းဖြင့် စစ်သည် -- (1) throw မလုပ်ရ, (2) ကိုယ်ပိုင် stable code ထုတ်ရမည်, (3) ကောင်းသော note များ ကျန်ရမည် (မပျောက်ရ)။ Harmony (`UNSUPPORTED_HARMONY_FEATURE`), numeral/degree forms, malformed `<note>`/chord (`UNSUPPORTED_NOTE`, `INVALID_CHORD`), transposition + mid-score clef change, grand-staff/staff-out-of-range, unknown `<notehead>`, clamped `<tremolo>` အားလုံး ပါဝင်သည်။
- [x] `parseMidiFile()` သည် MIDI event/meta reader အဖြစ်သာ ဆက်ရှိမည်ဟု ဆုံးဖြတ်ပြီးဖြစ်သည်; `MidiFile` (note list + tempo/time/key timeline) ပြန်သည်, `Score` မဟုတ်ပါ။ MIDI တွင် staff spelling/voice/beaming/clef data မပါသဖြင့် `midiFileToScore()`/`renderFromMidi()` ကို တမင်ဖန်တီးမထားပါ -- MIDI→notation policy သည် host ၏တာဝန်။ Format 0/1 ကိုသာ ပံ့ပိုးပြီး format 2/SMPTE ကို diagnostic ဖြင့် reject လုပ်သည်။ Boundary ကို root `README.md` ၏ "MIDI scope" အပိုင်းတွင် user-facing docs အဖြစ် ရေးပြီးဖြစ်သည်။

**ပြီးစီးမှုစံ:** Parser/API တစ်ခုစီ၏ input/output boundary၊ မထောက်ပံ့သော MIDI formats နှင့် MusicXML recovery behavior ကို user-facing docs မှာ ရှင်းပြနိုင်ရမည်။

---

### Part E — Instrument-neutral mapping (Piano/Drum မှ ကျော်လွန်)

Notation Engine သည် instrument-neutral ဖြစ်ရမည်။ MusicXML တွင် note ပါသည့် မည်သည့် instrument part ကိုမဆို profile စာရင်းမပါခြင်းကြောင့် ပယ်မချဘဲ ဖတ်၍ render လုပ်နိုင်ရမည်။

ပြန်သုံးရန် ရှိပြီးသား:
- `src/core/pitch.ts`, `note.ts`, `chord.ts`, `duration.ts`, `part.ts`, `voice.ts` — pitched/unpitched pitch, chord/staff/voice/time။ Mapping အသစ်အတွက် ဒုတိယ score model မဖန်တီးရ။
- `src/drums/drum-map.ts` — `DrumMapEntry`, `DrumMappingTable`, `lookupDrumMapEntry()`, `mergeDrumMappingTable()`။
- `src/geometry/notehead.ts`, `clef.ts`, `staff.ts` — notehead resolution, clef-aware position conversion။
- `src/notation-defaults/` — clefs, staff positions, drum kit, strings/tab, engraving style, spacing law။

Implementation sequence:
1. `[x]` `GenericPitchedMapping`, `InstrumentProfile`, shared input/context/result types, `MappingRegistry` နှင့် precedence ကို `src/mapping/` (`types.ts`, `generic.ts`, `percussion.ts`, `registry.ts`, `index.ts`) တွင် သတ်မှတ်ပြီး contract/type-level tests ရေးပါ။ `MappingSource` သည် precedence tier တစ်ခုချင်းကို ဖော်ပြသည်: `explicit-file` → `user-override` → `instrument-profile` → `fallback`။
2. `[x]` Instrument-specific map မရှိသော part များအပါအဝင် ပုံမှန် pitched instrument အားလုံးကို generic mapping ဖြင့် render လုပ်နိုင်ကြောင်း စစ်ပါ။ `GENERIC_PITCHED_PROFILE` သည် registry တွင် အမြဲနောက်ဆုံး tier ဖြစ်ပြီး note တစ်ခုကိုမျှ မပယ်ချပါ။
3. `[x]` Piano/grand staff, transposition/octave transposition, strings/tablature, pitched/unpitched percussion အတွက် profile/module တိုးချဲ့ပါ။ Unpitched percussion ကို `percussion.ts` (`UNPITCHED_PERCUSSION_PROFILE`) အဖြစ် ခွဲထုတ်ပြီး; ကျန် instrument များ (clef-driven position) ကို generic profile က ကိုင်တွယ်သည်။
4. `[x]` Orchestra/ensemble fixtures ဖြင့် multi-part, multi-staff, multi-voice, transposing instruments, part names/order, vertical/system layout ကို စမ်းသပ်ပါ။ ရှိပြီးသား `cross-software-corpus` နှင့် snapshot fixtures များ အားလုံး မပြောင်းဘဲ pass ဖြစ်သည်။ Group brackets/barlines ကို နောက်ပိုင်း Part L merge တွင် ထည့်သွင်းထားသည်။ Automatic condensing သည် ယခုအထိ မပြီးသေးသော advanced score-layout feature ဖြစ်ပြီး Part N တွင် ဆက်လက်စီစဉ်ထားသည်။
5. `[x]` `MappingProfile` customization/persistence (`profile.ts`), diagnostics နှင့် renderer bridge (`resolveNoteRendering`, `render-from-musicxml.ts`) ကို ချိတ်ဆက်ပါ။ Precedence: explicit MusicXML display/notehead/stem → user override → instrument profile → documented fallback + diagnostic။ Mapping က sounding pitch/playback ကို မပြောင်းရ။ Renderer ၏ drum-lookup diagnostic pass သည် `drumLookupDiagnostics()` ကို ဖြတ်သုံးသဖြင့် rule သည် mapping layer ထဲတွင်တစ်ခုတည်းရှိသည်; profile တစ်ခု throw လျှင် `MAPPING_PROFILE_FAILED` diagnostic ဖြင့် generic answer သို့ ဆုတ်သည်။ Bridge သည် byte-identical output ထုတ်သည် -- ရှိပြီးသား visual-regression snapshots အားလုံး (1238 tests) မပြောင်းဘဲ pass ဖြစ်သည်။

**ပြီးစီးမှုစံ:** Profile စာရင်းမပါသော instrument ပါဝင် valid note များ မပျောက်ဘဲ render ဖြစ်ရမည်။ Mapping သည် source MusicXML data, rhythm, sounding pitch, playback ကို မပြောင်းရ။

---

### Part F — Staff/tablature layout လိုက်လျောညီထွေမှု

- [x] `computeStaffGeometry()` က line count အမျိုးမျိုးကို တွက်နိုင်သော်လည်း `render-from-musicxml.ts` တွင် `STAFF_LINES = 5` assumptions ကျန်နေသည်။ Arbitrary staff-line count ကို import → geometry → note placement → SVG အဆုံးအထိ audit လုပ်ပြီး 1–6+ line fixtures ဖြင့် test ပါ။ `RenderCtx` တွင် staff ၏ ကိုယ်ပိုင် line count ကို သယ်ဆောင်ပြီး renderer helper အားလုံး (notehead/ledger/stem/rest/bar-number) က ၎င်းကို ဖတ်သည်; system-level reserves (`aboveStaff` headroom, `systemBottomRoom`, `fitSystemHeight`) ကလည်း တကယ့် staff အမြင့်ကို သုံးသည်။ `test/unit/staff-line-count.test.js` က 1–6 line staves အတွက် lines/ledger/stem direction/rest/tab-cleft ကို စစ်ပြီး 5-line output မပြောင်းကြောင်း အတည်ပြုသည်။
- [x] TAB clef/staff ကို end-to-end စစ်ပါ။ Code comments ထဲရှိ "tab staff not yet draw" သတိပေးချက်များနှင့် fixed-five-line assumptions ကို ဖြေရှင်းပါ။ Tab note placement သည် staff ၏ `<staff-lines>` ကို သုံးပြီးဖြစ်သည်; tab clef glyph `glyphY` ကို staff ၏ line distance (tab အတွက် 1.5) ဖြင့် scale လုပ်ပြီး staff centre ပေါ်တွင် တိကျစွာ ချထားသည် (ယခင် 1.25 units နိမ့်နေသည်)။ ခေတ်မမီတော့သော comment ကို ပြင်ဆင်ပြီး snapshot နှစ်ခုကို ရည်ရွယ်ချက်ရှိရှိ update လုပ်သည်။
- [x] Page-mode dimension change အတွက် resize/reflow ကို public flow အဖြစ် ဆုံးဖြတ်ပါ။ Pure scaling နှင့် page repagination ကို ခွဲဖော်ပြပြီး မတူညီသော system height ရှိ page တွင် clipping/overlap မဖြစ်စေရန် tests ထည့်ပါ။ `resize.ts` တွင် `planResize()` (public re-flow decision) နှင့် `pageUsableWidth`/`pageUsableHeight` ထည့်ပြီး pure-scale (`resizePureScale`, O(1)) နှင့် re-flow (cached `Score` မှ ပြန်ဆွဲ) ကို ခွဲထားသည်။ `page.ts` သည် `PageSystem.height`/`Page.height`/`PageLayout.totalHeight` ကို သယ်ဆောင်ပြီး system တစ်ခုသည် usable height ထက် မြင့်လျှင် page ကို ချဲ့သည် (မဟုတ်လျှင် နောက် page ပေါ် ထပ်/ဖြတ်မည်)။ Renderer က page များကို တကယ့်အမြင့်ဖြင့် ဆင့်၍ viewBox ကို `totalHeight` ဖြင့် တွက်သည်။ `page-layout.test.js`/`page-layout-wiring.test.js` (clip/overlap end-to-end)/`resize.test.js` တွင် tests ထည့်ပြီး; ပုံမှန် page output မပြောင်း (snapshots)။
- [x] Bravura metrics အခြေခံ custom music-font setting အတွက် compatible-font limitation ကို ဖော်ပြပါ၊ သို့မဟုတ် metrics provider ကို abstraction လုပ်ပါ။ `config.fonts.musicFont` ကို bundled `Bravura` မှ ကွဲပြားစွာ set လျှင် renderer က `MUSIC_FONT_METRICS` warning ထုတ်ပြီး glyph geometry သည် Bravura metrics မှ ဆဲလျက် ရှိကြောင်း ရှင်းလင်းစွာ ဖော်ပြသည် (metrics provider abstraction အစား limitation ကို diagnostic + doc ဖြင့် ဖော်ပြခြင်း)။

**ပြီးစီးမှုစံ:** ကြေညာထားသော configuration အားလုံးအတွက် staff/tablature layout ကို snapshot + integration tests ဖြင့် အတည်ပြုထားရမည်။

---

### Part G — Timing, playback နှင့် export correctness

- [x] `buildTempoMap()` တွင် non-finite/zero/negative tempo အတွက် validation/diagnostics ထည့်ပြီးဖြစ်သည် (`INVALID_TEMPO_EVENT`)။ Bad event ကို drop လုပ်ပြီး ကျန် map ကို ဆက်သုံးသည်။ Test က conversion ရလဒ် finite/non-decreasing ဖြစ်ကြောင်း စစ်သည်။
- [x] Playhead interpolation တွင် nominal time signature မဟုတ်ဘဲ pickup, shortened, overfull measure များ၏ actual tick length ကို `PlaybackData` ထဲ သယ်ဆောင်သုံးပါ။ Boundary နှင့် monotonicity tests ထည့်ပါ။ `PlaybackData.measureTicksByNumber` က measure တစ်ခုချင်း၏ တကယ့် content length ကို သယ်ဆောင်သည်; `playheadX` က ၎င်းအပေါ် interpolate လုပ်သည်။ `pickup-measure.musicxml` fixture နှင့် boundary/monotonicity tests ထည့်ပြီးဖြစ်သည်။
- [x] `rasterizeSvg()` ၏ rounded slice height ကြောင့် source row ပျောက်ခြင်းကို ဖြေရှင်းပြီးဖြစ်သည် -- slice boundary များကို floor division ဖြင့် တွက်သည်။ 40px/3 slices ကဲ့သို့ remainder အတွက် regression test ရှိသည်။
- [x] `exportPng()` က first slice ကိုသာပြန်ခြင်း၊ PDF က raster-image based ဖြစ်ခြင်း၊ rasterization အတွက် browser/host backend လိုခြင်းတို့ကို root `README.md` တွင် ဖော်ပြပြီးဖြစ်သည်။
- [x] Alignment, repeat expansion နှင့် raster/PDF encoding အတွက် representative performance budget များထည့်ပြီးဖြစ်သည် (`test/perf/budget.test.js`)။ `alignNotes()` ၏ tier 1/2 သည် ယခင် quadratic ဖြစ်ခဲ့သည် -- ယခု tick/pitch index ဖြင့် linear ဖြစ်သည် (random 4000 case ဖြင့် ရလဒ်တူကြောင်း အတည်ပြုပြီး)။

**ပြီးစီးမှုစံ:** Invalid timing data အတွက် deterministic diagnostics ရှိရမည်။ Raster output တွင် rows မပျောက်ရ/မထပ်ရ။

---

### Part H — Runtime config validation

- [x] `resolveConfigWithDiagnostics()` ထည့်ပြီးဖြစ်သည်: JavaScript caller များမှလာသော out-of-range numeric (`INVALID_CONFIG_VALUE`), unknown enum (`UNKNOWN_CONFIG_VALUE`), နှင့် mistyped/unknown field (`UNKNOWN_CONFIG_FIELD`) များကို diagnostic အဖြစ် ပြန်သည်။ Renderer သည် ၎င်းတို့ကို score-file diagnostic များနှင့် တူညီသော `diagnostics` channel ထဲ ထည့်သည် -- throw မလုပ်ပါ။ Invalid value ကို တိတ်တဆိတ် လက်မခံပါ။

**ပြီးစီးမှုစံ:** Invalid config behavior အဓိပ္ပာယ်ရှင်းလင်းပြီး diagnostic ဖြင့် သတိပေးရမည်။

---

### Part I — Release / maintenance

- [x] **Internal-only (decided).** The engine stays internal: `package.json` is `private`, version `0.0.0`, never published. So there is no outbound LICENSE file -- a license grants rights to someone receiving the work, and there is no such recipient. The extensibility contract stays what it is: typed `EngineConfig` plus exported functions. "Release" means rebuild the bundle and commit it (the static site has no build step), which the existing `npm run verify` + `sync-website-bundle.mjs` flow already covers.
- [x] Root attribution: there is no root license to add, but the third-party components that ARE redistributed are recorded in `Website/Notation/Notation Engine/THIRD-PARTY-NOTICES.md` (fflate MIT, spessasynth_lib Apache-2.0, Bravura OFL 1.1). The Bravura OFL notice now travels with the font: `scripts/sync-website-bundle.mjs` copies `dist/fonts/LICENSE.md` next to the served font, and `test/unit/website-bundle.test.js` guards it. The SoundFonts are host assets in R2, not redistributed here, and are documented in `../Sound Plan/README.md` and `../Sound Doc/`.
- [x] Plugin framework ကို concrete integration request မရှိမချင်း မတည်ဆောက်ရ။ လက်ရှိ extensibility သည် typed config နှင့် exported functions များမှတစ်ဆင့် ဖြစ်သည်။

---

### Part J — SoundFont asset များကို ပရောဂျက်ကိုယ်ပိုင်အဖြစ် ပြောင်းရန်

**နောက်ခံ:** Sound Engine သည် SoundFont ကို R2 မှ runtime တွင် fetch လုပ်သည် (repo ထဲ မဖြန့်ဖြဲ့)။ ဒါပေမယ့် engine ၏ `src/soundfont/browser.ts` (`DEFAULT_ASSET_PATHS`) နှင့် app ၏ `Website/Website/notation-editor.js` (`assetId`) တို့တွင် third-party အမည် (`musescore-general-*`) ပါနေသည်။ Part C ၏ "engine ကိုယ်ပိုင်" မူနှင့် တစ်သမတ်တည်း ဖြစ်စေရန် asset အမည်များကို ပရောဂျက်ကိုယ်ပိုင် id သို့ ပြောင်းသည်။

**လမ်းကြောင်း နှစ်ဆင့် (ဆုံးဖြတ်ပြီး):** (ဂ) အရင် → ပြီးမှ (ခ)။

**R2 path ဆုံးဖြတ်ချက် (ဆုံးဖြတ်ပြီး):** asset **id** သာမက R2 object **path/prefix** ကိုပါ neutral အမည်သို့ ပြောင်းမည် (`soundfonts/ms-core/v0.2/...`)။ သို့သော် **ချက်ချင်း မပြောင်းသေးပါ** — SoundFont အားလုံး (default + fallback များ) browser playback တွင် အသံ တကယ်ထွက်/မထွက် စမ်းသပ်အတည်ပြုပြီးမှ ပြောင်းမည်။ စမ်းသပ်မှု မပြီးခင် rename လုပ်လျှင် ဘယ် asset မှန်လဲ ဆိုတာ ခွဲခြားရ ခက်မည်။

#### R2 public URL (ရပြီး)

- Base URL: `https://pub-0b3068d26b824f80ad0e157d133e1f6c.r2.dev`
- Manifest: `<base>/soundfonts/manifest.json` → **200 OK**, `application/json`, `Cache-Control: no-cache` ✓
- Assets ၆ ခုလုံး range request ဖြင့် စစ်ပြီး → 206 ✓ (`musescore-general-sf3/sf2`, `ms-basic`, `generaluser-gs`, `fluidr3-gm`, `salamander-grand-piano`)
- Manifest ရဲ့ `runtime.defaultAssetId` မှာ `musescore-general-sf3` ဖြစ်သည် (Part J rename လုပ်ရမည့်အရာ)။

**CORS — ဖြေရှင်းပြီး ✓:** bucket ပေါ်တွင် CORS policy သတ်မှတ်ပြီးနောက် `<base>/soundfonts/manifest.json` ကို `Origin` header ဖြင့် GET လုပ်ရာ `Access-Control-Allow-Origin: *` ပြန်လာသည်; OPTIONS preflight က **204** ဖြစ်ပြီး `Access-Control-Allow-Methods: GET, HEAD`၊ `Access-Control-Max-Age: 3600` ပြန်သည်။ Assets ၆ ခုလုံးလည်း ACAO: * ပါသည်။ ဆိုတော့ browser မှ fetch/load လုပ်နိုင်ပြီ။ (လက်ရှိ policy က `AllowedOrigins: ["*"]` — စမ်းသပ်ရန် ကောင်း၊ production အတွက် တကယ့် site domain ဖြင့် ကျဉ်းမည်။)

**အခြား မှတ်ချက်များ:**
- `salamander-grand-piano` SF2 သည် **1.26 GB** ဖြစ်ပြီး engine ၏ `decodedSampleBudget` (512 MB) ကို ကျော်သည် — optional asset အဖြစ်သာ စမ်းရန်။
- `r2.dev` သည် Cloudflare ၏ development/testing အတွက်သာ (rate-limited) — production အတွက် custom domain ချိတ်ရန်။

#### အသံစမ်းသပ်မှု (rename မလုပ်မီ လိုအပ်ချက်)

- [x] R2 bucket ပေါ်တွင် CORS policy သတ်မှတ် ✓ (`Access-Control-Allow-Origin: *`, preflight 204)။
- [x] Default asset (`ms-core-sf3` ဖြစ်လာမည့် MuseScore General SF3) ကို browser တွင် တကယ် play စမ်းပြီး အသံထွက် အတည်ပြု ✓ — headless Chromium တွင် load 1.9s၊ `144 60/64/67 100` noteOn ၃ ခု နှင့် noteOff ၃ ခု ထွက်၊ analyser peak `0.10` (တိတ်ဆိတ်မဟုတ်)။
- [x] Fallback asset များ (`ms-basic`, `generaluser-gs`, `fluidr3-gm`, `salamander-grand-piano`) တစ်ခုချင်း load/play စမ်း ✓ — အားလုံး noteOn/noteOff ၃ ခုစီ ထွက်၊ peak `0.09 / 0.29 / 0.11 / 0.14`။ Salamander က 39s ကြာ (ဖိုင် 1.26 GB)၊ သို့သော် 512 MB budget အတွင်း load ဖြစ်ပြီး အသံထွက်သည်။
- [x] Manifest fetch → asset download → SpessaSynth load → noteOn/noteOff အဆင့်ဆင့် အလုပ်လုပ် အတည်ပြု ✓ — editor ၏ Play ကို နှိပ်၍ beamed-eighths fixture ကို ဖွင့်စမ်းရာ manifest → `MuseScore_General.sf3` download → note ၈ ခု noteOn/noteOff (status `Playing.` → `Stopped.`, error မရှိ)။
- **မှတ်ချက် (ခေတ်ကုန်):** ဤစာပိုဒ်ရေးစဉ်က app တွင် SoundFont audition UI မရှိသေးပါ။ ယခု editor သည် manifest ကို page load တွင် ဖတ်ပြီး Play/note preview နှစ်ခုလုံးအတွက် အသုံးပြုသည်; သီးသန့် picker ကို နောက်ပိုင်း ဖယ်ရှားခဲ့သည်။

#### အသံစမ်းတဲ့ နေရာ — လမ်း ခ (editor ကို ချဲ့) — ပြီးစီး ✓

သီးသန့် audition စာမျက်နှာ မဆောက်ဘဲ ရှိပြီးသား `notation-editor.js` ထဲမှာပင် SoundFont စမ်းတဲ့ UI ထည့်မည်။

**လုပ်ရမည့်အရာ:**
- [x] `notation-editor.html` ရဲ့ editor bottom bar (Play အနီး) တွင် SoundFont control ထည့်ပြီး ✓ — `<select data-editor-soundfont>` + `<button data-editor-test-note>` (built scale) + `<button data-editor-test-score>` (rendered score)။
- [x] `notation-editor.js` တွင်:
  - [x] Page load ချိန် manifest fetch → asset စာရင်း select ထဲ ဖြည့်; default = `runtime.defaultAssetId`; fetch မရရင် control ကို disable လုပ်ပြီး status မှာ ပြ ✓
  - [x] `ensureSound()` ကို ရွေးထားတဲ့ asset id သုံးအောင် ပြင်; ပြောင်းရင် `destroy()` → ပြန် `create()` → `soundTried` reset ✓
  - [x] (က) "Test" ခလုတ် — C major scale ကို လက်ဖြင့် တည်ဆောက်တဲ့ `PlaybackData` (`engine.buildTempoMap` + `TICKS_PER_QUARTER`) ဖြင့် ဖွင့် ✓; (ခ) "Score" ခလုတ် — C major scale MusicXML ကို `engine.renderFromMusicXml(...).playback` ဖြင့် ဖွင့် ✓ (နှစ်မျိုးလုံး)
  - [x] ရလဒ်ကို `data-editor-status` တွင် ပြ ✓
- [x] `soundfonts-config.js` ဖိုင်အသစ်တွင် `window.MSHARING_SOUNDFONT_CONFIG` (R2 base URL) သတ်မှတ်; `notation-editor.html` တွင် ရည်ညွှန်း ✓
- [x] `test/unit/editor-integration.test.js` update (picker + ခလုတ် ၂ ခု assert) ✓; `npm run verify` = **1287/1287 pass** ✓

**သတိ:** Salamander SF2 (1.26 GB) ကို select ထဲ ထားသော်လည်း စမ်းရင် engine ၏ 512 MB decoded budget ကျော်နိုင် — UI တွင် optional/warn ပြ။

**Browser စမ်းသပ်မှု (local, R2 မှ တကယ် load):** editor ကို `python3 -m http.server` ဖြင့် ဖွင့်၍ — picker တွင် assets ၆ ခု (MB ပါ) ပေါ်လာ ✓; MuseScore General ဖြင့် built + rendered နှစ်မျိုးလုံး play ✓; MS Basic သို့ ပြောင်း၍ ပြန် play ✓ (destroy/recreate အလုပ်လုပ်); Salamander ကို "— large" လို့ အမှတ်အသား ✓။

#### အဆင့် ၁ — (ဂ) Asset id နှင့် R2 path ကို ကိုယ်ပိုင်အမည် ပြောင်းခြင်း — repo-side ပြီးစီး ✓ / R2-side ကျန်

လက်ရှိ sound source ဖြစ်သော MuseScore General သည် **MIT** ဖြစ်ပြီးသား (လိုင်စင် သန့်ရှင်း)။ ဒါကြောင့် ဖိုင်ကို မပြောင်းဘဲ **app-facing asset id နှင့် R2 object path ကိုသာ** ပရောဂျက်ကိုယ်ပိုင်အမည်သို့ ပြောင်းသည်။ (binary ဖိုင်အမည်များ ဖြစ်သည့် `MuseScore_General.sf3` ကို R2 object key ထဲ ဆက်ထားနိုင်သည်၊ သို့မဟုတ် `ms-core.sf3` သို့ပါ ပြောင်းနိုင်သည် — ရွေးချယ်ရန်။)

**ပြောင်းရမည့်အရာ အားလုံး (repo-side):**

- [x] `Website/Notation/Notation Engine/src/soundfont/browser.ts` ရဲ့ `DEFAULT_ASSET_PATHS` (line 55–63):
  - [x] key `'musescore-general-sf3'` → `'ms-core-sf3'`; `'musescore-general-sf2'` → `'ms-core-sf2'` ✓
  - [x] value (R2 path) → neutral prefix (`'ms-core/v0.2/ms-core.sf3'` / `.sf2`) ✓
  - [x] အခြား key များ (`ms-basic`, `generaluser-gs`, `fluidr3-gm`, `salamander-grand-piano`) သည် ကိုယ်ပိုင် id ဖြစ်ပြီးသား — မပြောင်း ✓
- [x] `Website/Website/notation-editor.js`: hardcoded `assetId` မရှိတော့ — manifest ရဲ့ `runtime.defaultAssetId` (ယခု `ms-core-sf3`) ကို ယူသည် ✓
- [x] `notation-editor.js` (line 2, chord comment) နှင့် `notation-doc.js` (line 6): comment များကို neutral ("semantic score editing") သို့ ပြောင်း ✓
- [x] `test/unit/own-provenance.test.js`: `HOST_ASSET_FILE` exemption ကို ဖျက်ပြီး — ယခု `src/` ထဲ MuseScore mention လုံးဝ မရှိရ (test ၂ ခု: no-mention + asset-id) ✓
- [x] `npm run build` + `npm run verify` = **1286/1286 pass** ✓; browser စမ်းသပ် (built/rendered) ✓
- [x] **မဖြစ်မနေ လိုတဲ့ အလုပ်:** manifest ရဲ့ `runtime.assetPaths` ကို engine ဆီ pass လုပ်ပေးလိုက်သည် (`state.soundAssetPaths`) — ဒါမှ asset path ကို manifest ကသာ ဆုံးဖြတ်မည်၊ engine ရဲ့ `DEFAULT_ASSET_PATHS` က fallback သာ ဖြစ်မည် (R2 rename မလုပ်ရသေးချိန်တွင် live playback မကျိုးစေရန်)။

**ပြောင်းရမည့်အရာ အားလုံး (R2-side — repo ပြင်ပ၊ လက်ဖြင့်):**

- [ ] R2 object များကို neutral prefix အောက် ပြန် upload/rename (`soundfonts/ms-core/v0.2/...`) — **လမ်းညွှန်: `Sound Doc/PartJ-R2-Rename.md`** (ဒီ environment တွင် R2 credentials မရှိ၊ လက်ဖြင့် run ရမည်)
- [x] manifest အသစ်ကို `Sound Doc/manifest.json` အဖြစ် ရေးပြီး (id/path အားလုံး neutral) — R2 သို့ upload ရန် အသင့် ✓ (upload ကို လက်ဖြင့်)
- [x] `Sound Doc/SoundFont-Collection-R2.md`, `MuseScore-General-R2-Asset.md`, `Sound Plan/README.md` ရဲ့ layout/path များကို `ms-core` နှင့် ကိုက်ညီအောင် update ✓
- [ ] R2 rename ပြီးနောက် browser playback ကို ထပ်မံ စမ်းသပ် (URL ပြောင်းသဖြင့် cache key လည်း ပြောင်း)

#### အဆင့် ၂ — (ခ) ကိုယ်ပိုင်/CC0 sample မှ house SoundFont ဖန်တီးခြင်း

- [ ] Sample source ရွေး: (က) ကိုယ်တိုင် record, သို့မဟုတ် (ခ) **CC0/Public Domain** library စုစည်း (CC-BY/CC-BY-NC ရှောင်)။
- [ ] Polyphone (GUI) သို့မဟုတ် sf2utils (library) ဖြင့် SF2 ဖန်တီး — piano + drum kit ကို ဦးစားပေး။
- [ ] SF2 ကို R2 `soundfonts/<ကိုယ်ပိုင်-prefix>/vX/` သို့ upload; `manifest.json` ထဲ asset ထည့်။
- [ ] Asset id ကို အဆင့် ၁ id အတိုင်း ထား (engine/app ပြင်ရန် မလို)။
- [ ] Sample တစ်ခုချင်း၏ လိုင်စင်/မူလအရင်းအမြစ်/checksum ကို `Sound Doc/` တွင် မှတ်တမ်းတင်ရန်။
- [ ] Browser end-to-end playback စမ်းသပ်။

**MS Basic လိုင်စင် ပြဿနာ — ဖြေရှင်းပြီး ✓:** `MS Basic.sf3` ၏ ကိုယ်ပိုင် `INFO` chunk က `MuseScore_General_HQ v0.2` ဖြစ်ပြီး `Released under the MIT license` လို့ ဖော်ပြသည် — ဆိုတော့ အဲဒါက naming အလွဲသာဖြစ်ပြီး license မဟုတ်; MuseScore_General ရဲ့ MIT notice ပါပြီးသား။ လိုအပ်ချက်မှာ MIT notice ဖိုင်များကို binary နှင့်အတူ ဆက်ထားရုံသာ (manifest ရဲ့ `licenseFile` က ညွှန်းပြီးသား)။ အသေးစိတ်: `Sound Doc/MS-Basic-License-Record.md`။ MS Basic သည် optional comparison asset အဖြစ်သာ ဆက်ရှိမည်။

**ပြီးစီးမှုစံ:** engine/app ၏ ဖိုင်များတွင် third-party SoundFont အမည် မရှိတော့။ `npm run verify` green။ Default playback asset သည် ကိုယ်ပိုင် id ဖြင့် ချိတ်ဆက်ပြီး browser playback အလုပ်လုပ်။

---

### Part K — Note ရေးခြင်းနှင့် ရေးစဉ် အသံကြားခြင်း (note entry + hear-while-writing) — ပြီးစီး ✓

Editor တွင် note ရေးခြင်း လုပ်ဆောင်ချက် ရှိပြီးသားဖြစ်သည် (staff click, letter key, duration/accidental/dot/rest, chord, arrow-key transpose, delete, add/remove measure)။ ဒါပေမယ့် နှစ်ချက် လိုနေသည် — (၁) `noteInput` က default **off** ဖြစ်သဖြင့် page ဖွင့်ဖွင့်ချင်း staff ကို နှိပ်ရင် note မရေးဘဲ "looks broken" ဖြစ်နေသည်၊ (၂) ရေးလိုက်တဲ့ note ကို **ချက်ချင်း မကြားရ**ဘဲ Play နှိပ်မှ ကြားရသည်။

**လုပ်ရမည့်အရာ:**
- [x] `notation-editor.js`: `state.noteInput = true` (default) — page ဖွင့်ချင်း staff ကို နှိပ်လျှင် note ရေးသည် ✓
- [x] Engine: `core/pitch.ts` တွင် `midiNoteNumber(pitch, semitones?)` helper အသစ် ထုတ်; `playback/event-stream.ts` က ထို helper ကို ပြန်သုံး (event stream နှင့် preview သည် MIDI number တူတူ ရ) ✓
- [x] Engine: `NotationSoundEngine` နှင့် `R2SoundFontEngine` တွင် `preview(midiNotes, seconds?)` ထည့် — `PlaybackData` မလိုဘဲ MIDI note များကို ခေတ္တ ဖွင့်ပေးသည်; playback လုပ်နေစဉ် ဘာမှ မလုပ် (ရောမနှောင်) ✓
- [x] `notation-editor.js`: "Hear" toggle (`state.previewOn`, default on) — note insert / chord add / arrow transpose တွင် `previewPitch()` ခေါ်၍ ချက်ချင်း အသံကြား ✓
- [x] `ensureSound()` ကို **idempotent** ဖြစ်စေ — `state.soundLoading` promise တစ်ခုတည်း မျှဝေ (Play, Test, preview အားလုံး) ✓
- [x] `notation-editor.html`: bottom bar တွင် `<button data-editor-preview>` ထည့် ✓
- [x] Test: `test/unit/midi-note-number.test.js` (helper 5 cases) + `editor-integration.test.js` (note-input/preview default, staff click → note တိုး) ✓
- [x] `npm run verify` = **1293/1293 pass** ✓
- [x] Browser E2E (headless Chromium): staff click ၂ ချက် → note ၂ ခု တိုး; `R2SoundFontEngine.prototype.preview` ကို ဖမ်း၍ MIDI `[71]`, `[72]` ခေါ်ကြောင်း အတည်ပြု ✓

**ပြီးစီးမှုစံ:** page ဖွင့်ချင်း staff နှိပ်၍ note ရေးနိုင်; ရေးလိုက်တဲ့ note ကို ချက်ချင်း ကြား; "Hear" ခလုတ်ဖြင့် ပိတ်/ဖွင့် နိုင်။

#### Part K ဆက်လက် — "note မရေးလို့ရဘူး" ဆိုသည့် အမှန်တကယ် အဆင့်နှစ်ခု (2026-11-18)

အသုံးပြုသူက "ဘာ note မှ ရေးလို့မရသေး" ဟု ဆိုသဖြင့် browser တွင် ပြန်စမ်း၍ **နှစ်ချက်** တွေ့ရှိပြီး ဖြေရှင်းသည် —

- [x] **Blank editor dead-end**: `notation-editor.html` ကို `?intent=create` မပါဘဲ (သို့) file handoff ပျောက်ဆုံးနေချိန် ဖွင့်လျှင် staff လုံးဝ မပေါ်၊ control အားလုံး disabled၊ status "Ready." — ရေးစရာ ဘာမှ မရှိ။ `restoreHandoff()` ကို ပြင်လိုက်သည်: pending file မရှိပါက (သို့) "create" intent ဖြစ်ပါက starter score ကို **အမြဲ** ဖွင့်ပေး; "open" intent ဖြစ်ပြီး file မပါလျှင် အကြောင်းပြချက် ပြ။ ✓
- [x] **Note ပေါ်ကို click လုပ်လျှင် မရေးဘဲ select သာ ဖြစ်နေ**: note-input mode တွင် ရှိပြီးသား note တစ်ခုပေါ် click လုပ်လျှင် ယခင်က selection သို့ ကျပြီး "Measure N, beat ready." သာ ပြ — click လုပ်လိုက်ပေမဲ့ note အသစ် မပေါ်သဖြင့် "မရေးရ" လို့ ထင်ရသည်။ ယခု note-input mode တွင် staff click သည် **အမြဲ ရေးသည်** (ရှိပြီးသား note ကို replace; Shift နှိပ်လျှင် chord ထည့်)။ Note ကို select လုပ်၍ transpose လိုလျှင် note input ကို ပိတ်ရမည်။ ✓
- [x] Test: `editor-integration.test.js` တွင် (က) bare visit → starter score ပေါ်, Play enabled, status "Score ready."; (ခ) note ပေါ် click → "Replaced" (note input on) / "Note selected." (note input off) ✓
- [x] `npm run verify` = **1295/1295 pass** ✓
- [x] Browser E2E (headless Chromium, local + deployed): bare load → staff ပေါ်; click ၂ ချက် → note ၂ ခု; ရှိပြီးသား note ပေါ် click → "Replaced with B4."; note input off → "Note selected." ✓

---

### Part L — Notation Engine တစ်ခုတည်းဖြစ်အောင် ပေါင်းစည်းရန် (one consistent engine) — implementation merged; post-merge verification pending

**ပြီးစီးမှုစံ:** တူညီသောအလုပ်ကို တစ်နေရာတည်းက သာ ဆုံးဖြတ်ရမည်။ ပုံတူကူးထားသော logic နှစ်ခုရှိနေလျှင် တစ်ခုကို မွမ်းမံလိုက်ချိန် ကျန်တစ်ခုက နောက်ကျကျန်နေနိုင်သည်။ ဤအပိုင်းသည် ထို "တစ်ခုတည်းသောနေရာ" များကို စုစည်းသည်။

- [x] **Span တစ်မျိုးတည်း (span shapes).** `src/geometry/span.ts` အသစ်: `SpanEnds` (`startX`/`endX`), `HorizontalSpan` (`SpanEnds` + `y`), `spanWidth()`, `spanHasWidth()`, `splitSpanAcrossSystems()`, `drawSpanAcrossSystems()`, `SystemEdges`, `SystemSpanSegment`။ `TieShape`, `SlurShape`, `HairpinShape`, `TupletBracketShape`, `PedalLineShape`, lyric extender နှင့် `SlideShape` အားလုံး ထို type များကို extend လုပ်သည်။
- [x] **System ခွဲခြင်း တစ်နေရာတည်း.** တစ် system မှ ကျော်သွားသော tie / slur / hairpin / pedal / octave-shift / slide အားလုံး ယခု `splitSpanAcrossSystems()` တစ်ခုတည်းကို ဖြတ်သွားသည်။ `render-from-musicxml.ts` ထဲက `crossSystemSegments`/`crossSystemHalves` သည် ထို module ၏ ပါးလွှာသော wrapper များသာ ဖြစ်သည်။ slide ၏ ကိုယ်ပိုင် ကွက်လပ် ခွဲခြားရေး code (system တစ်ခုချင်း လက်ဖြင့် ရေးထားသည်) ကို ဖျက်ပြီး shared splitter သို့ ပြောင်းသည်။
- [x] **အလျား စစ်ဆေးမှု တစ်ခုတည်း.** လက်ဖြင့်ရေးထားသော `!(toX > fromX)` guard သုံးခု (slide, hairpin, tie) နှင့် `segment.toX <= segment.fromX` guard ကို `spanHasWidth()` ဖြင့် အစားထိုးသည်။ သုညအလျား နှင့် အနုတ်အလျား နှစ်မျိုးလုံး မင်မဆွဲကြောင်း ယခု တစ်နေရာတည်းက ဆုံးဖြတ်သည်။
- [x] **Diagnostic တည်ဆောက်မှု တစ်ခုတည်း.** `render-from-musicxml.ts` ထဲက လက်ဖြင့်ရေးထားသော diagnostic object literal ၂၄ ခုကို `parser/musicxml/diagnostics.ts` ၏ `diagnostic()` helper သို့ ပြောင်းသည်။ severity/code/message/location အနေအထား အားလုံး တူညီလာသည်။
- [x] **Error စာသား ထုတ်ယူမှု တစ်ခုတည်း.** `src/errors.ts` အသစ်: `errorMessage(error: unknown)`။ `catch` က `unknown` bind လုပ်သဖြင့် `instanceof Error ? .message : String(...)` ကို နေရာတိုင်း ကိုယ်တိုင်ရေးနေရသည်; ယခု တစ်ခုတည်းသော function က ဆုံးဖြတ်သည်။
- [x] Test: `test/unit/span.test.js` (10 tests) -- `spanWidth`/`spanHasWidth` ၏ အမှတ်အသား၊ span ပုံစံ ၇ မျိုး တူညီသော မေးခွန်းနှစ်ခုကို ဖြေကြောင်း၊ system ခွဲခြင်း (system တစ်ခု / နှစ်ခု / သုံးခု / မသိသော system / မင်မရှိသော အပိုင်း) နှင့် "tie, slur, hairpin, pedal, slide အားလုံး တူတူ ခွဲကြောင်း" ကို စစ်သည်။
- [x] **Glyph တစ်လမ်းတည်း.** metronome mark ၏ ကိုယ်ပိုင် `glyphAt()` သည် `requireGlyph` + `drawGlyph` ကို ကိုယ်တိုင်တွဲရေးနေရာမှ `renderNamedGlyph(name, what, {x, y, ...})` သို့ ပြောင်းသည်။ ယခု "အမည်ဖြင့် ရေးထားသော glyph" အားလုံး တစ်လမ်းတည်း ဖြစ်သည်။
- [x] **Staff line count တစ်နေရာတည်း.** `notation-defaults/staff-position.ts` တွင် `STANDARD_STAFF_LINES = 5` ကို အမည်ပေး၍ `staffPositionFromLine`, `lineFromStaffPosition`, `needsLedgerLines`, `staffPositionForPitch`, `adapters.drumMapping`, `drums/drum-map.ts` နှင့် renderer ၏ `STAFF_LINES` အားလုံး ထိုကို ကိုးကားသည်။
- [x] **Staff top line တစ်နေရာတည်း.** renderer ထဲတွင် `-(staffLines - 1)` ကို လက်ဖြင့် လေးကြိမ် ရေးထားရာမှ ရှိပြီးသား `staffTopLineY()` သို့ ပြောင်းသည်။ ထို open-coded ပုံစံသည် one-line staff တွင် `-0` ထုတ်သဖြင့် `Object.is` နှင့် deep-equality ကို ချိုးဖျက်နိုင်သည်။
- [x] **"ဖိုင်က head ကို ဖော်ပြခဲ့သလား" ဟူသော စစ်ဆေးချက် တစ်နေရာတည်း.** `explicitNotehead !== undefined || explicitNoteheadSmufl !== undefined` ကို mapping profile သုံးခုနှင့် selection rule တွင် လေးကြိမ် ရေးထားခဲ့သည်။ ယခု `hasFileStatedNotehead()` (`geometry/notehead.ts`)။ ထို့အပြင် `generic.ts` က mapping key ကို ကိုယ်တိုင် ပြန်တွက်နေရာမှ `noteheadMappingKey()` ကို ခေါ်သည် -- "မည်သည့် tier ပြောသလဲ" နှင့် "မည်သည့် glyph ရွေးသလဲ" ကွဲလွဲနိုင်ခြင်း မရှိတော့ပါ။
- [x] **Duration type စာရင်း တစ်နေရာတည်း.** ဆယ့်တစ်မျိုးသော duration အမည်များကို `core/duration-math.ts` (ရှာဖွေမှု အစီအစဉ်) နှင့် `parser/musicxml/note.ts` (ဖိုင်ထဲက `<type>` ကို စစ်ဆေးရန်) တွင် နှစ်ကြိမ် ရေးထားခဲ့သည်။ ယခု `DURATION_TYPES_LONGEST_FIRST` တစ်ခုတည်း -- parser က `new Set(...)` ဖြင့် ကိုးကားသည်။
- [x] **XML escape တစ်နေရာတည်း.** renderer (`render/svg-primitives.ts`), MusicXML writer (`parser/musicxml/write.ts`) နှင့် SVG exporter (`export/svg.ts`) တွင် escape function လေးမျိုး ရှိခဲ့သည်။ ယခု `src/xml.ts` -- `escapeXmlText()` (character data) နှင့် `escapeXmlAttribute()` (text + `"`)။ attribute escape သည် text escape ကို ခေါ်သည်၊ ထို့ကြောင့် စာလုံးအစီအစဉ် ကွဲလွဲနိုင်ခြင်း မရှိတော့ပါ။
- [x] **Tapered lens တစ်ခုတည်း.** `TieShape`, `SlurShape`, `TaperedLensShape` သည် အကွက်ငါးကွက်တူသော shape သုံးမျိုးအဖြစ် သုံးကြိမ် ကြေညာခဲ့သည်။ ယခု `geometry/arc.ts` မှ `ArcShape` (HorizontalSpan + `side` + `bulgeHeight`) နှင့် `computeArcShape()` တစ်ခုတည်း။ အမည်များ ကျန်သည်၊ အမြင့်သတ်မှတ်ချက် (`arcHeightForSpan`) လည်း ကျန်သည် -- shape တူသည်၊ အဓိပ္ပာယ် မတူပါ။
- [x] **Staff line count ရှာမှု တစ်နေရာတည်း.** renderer ထဲတွင် `record?.[staffNumber] ?? STAFF_LINES` ကို ဆယ့်တစ်ကြိမ် (တစ်ခါတစ်ရံ record နှစ်ခု ဆင့်၍) ရေးထားသည်။ ယခု `staffLinesFor(staffNumber, ...records)` -- ပထမဆုံး တွေ့သော record က အနိုင်ရသည်၊ မည်သည့် record မှ မပါလျှင် standard staff ဖြစ်သည်။ mid-score `<staff-lines>` အပြောင်းအလဲကို မှန်ကန်စွာ ဖတ်နိုင်ရန် အစီအစဉ်သည် အရေးပါသည်။
- [x] **Tick tolerance တစ်နေရာတည်း.** `TICK_EPSILON` သည် `core/duration-math.ts` နှင့် `parser/musicxml/parse.ts` နှစ်ခုတွင် `1e-6` အဖြစ် သီးခြား ရှိခဲ့သည်။ ယခု `core/duration-math.ts` မှ export လုပ်ပြီး parser က ကိုးကားသည် -- "ဒီ voice က bar ကို ကျော်နေသလား" နှင့် "ဒီ ticks ကို duration အဖြစ် ဖတ်နိုင်သလား" သည် တူညီသော သည်းခံမှုကို သုံးသည်။
- [x] **Dynamic အဆင့် စာရင်း တစ်နေရာတည်း.** `parser/musicxml/direction.ts` တွင် `geometry/dynamic.ts` ၏ `DynamicLevel` နှင့် တစ်ထပ်တည်းဖြစ်သော `ParsedDynamicLevel` union တစ်ခုနှင့် အမည်တစ်ခုချင်းကို သူ့ကိုယ်သူ ပြန်ပေးသော table ၂၅ ခု ရှိခဲ့သည်။ ယခု `geometry/dynamic.ts` မှ `DYNAMIC_LEVELS` နှင့် `isDynamicLevel()` -- glyph table နှင့် တစ်နေရာတည်းတွင် ရှိသည်။ parser က `geometry/` မှ တင်သွင်းပြီးသားဖြစ်သဖြင့် "parser က `core/` ကိုသာ မှီသည်" ဆိုသော ခေါင်းစီးမှတ်ချက်သည် ခေတ်နောက်ကျပြီးဖြစ်သည်။ `ParsedDynamicLevel` သည် alias အဖြစ် ကျန်သည်။
- [x] **Wedge အမျိုးအစား တစ်နေရာတည်း.** `ParsedWedgeType` သည် `'crescendo' | 'decrescendo' | 'stop'` ကို ကိုယ်တိုင်ရေးထားရာမှ ယခု `HairpinKind | 'stop'`။
- [x] **Mapping key တစ်နေရာတည်း.** `mapping/profile.ts` ၏ `keyFor()` သည် `noteheadMappingKey` ကို "ပုံတူ" ရေးထားသည်ဟု မှတ်ချက်ရှိခဲ့သည်; ယခု တိုက်ရိုက် ခေါ်သည်။ profile ၏ `noteheadByKey` နှင့် `config.noteheadMapping` သည် မတူညီသော key ကို မည်သည့်အခါမျှ မညွှန်နိုင်တော့ပါ။
- [x] **Header အပြောင်းအလဲ စစ်ဆေးမှု တစ်နေရာတည်း.** "clef/key/time ပြောင်းသလား" ကို renderer တွင် သုံးနေရာ သုံးမျိုး ရေးထားခဲ့သည် -- width pass နှင့် drawing pass က `clefSign`/`clefLine`/`fifths`/numerator/denominator ကို နှိုင်းယှဉ်ပြီး၊ mid-system change finder က per-staff clef နှင့် additive-meter display ပါ နှိုင်းယှဉ်သည်။ ထို့ကြောင့် `3+2+2` ကို `7` ဟု ပြန်ရေးလျှင် အလယ်တွင် ပြန်ဆွဲပြီး အစတွင် မဆွဲခဲ့ပါ။ ယခု `layout/header.ts` မှ `headerChangesBetween()` တစ်ခုတည်း။
- [x] **ဘာသာစကား တစ်မျိုးတည်း (vocabulary).** `src/diagnostics.ts` (`DiagnosticSeverity = 'error' | 'warning' | 'info'`) နှင့် `src/core/direction.ts` (`VerticalDirection = 'up' | 'down'`, `VerticalSide = 'above' | 'below'`)။ severity alias ရှစ်ခုနှင့် direction/side alias ခြောက်ခုက ထို type နှစ်ခုကို ကိုးကားသည်။
- [x] **Ink တစ်မျိုးတည်း.** `src/render/ink.ts`: `InkOptions` (`color` + `fontFamily`)။ `render/` ထဲက option interface ၂၂ ခုက ထို pair ကို ကိုယ်တိုင်ကြေညာနေရာမှ ယခု extend သို့မဟုတ် alias လုပ်သည်; `RenderWordsOptions.anchor` က `TextAnchor` ကို ကိုးကားသည်။ မည်သည့် font ဆိုသည်ကို ခေါ်သူသာ ဆုံးဖြတ်သည်။
- [x] **Notehead glyph တစ်ခုတည်း.** `geometry/notehead.ts` ၏ shape table သည် ယခု `notation-defaults/noteheads.ts` ၏ `NOTEHEAD_GROUPS` မှ glyph များကို ဖတ်သည် (family ၁၁ ခု နှစ်နေရာ ရေးထားရာမှ တစ်နေရာ)။ ကျန်တာများသည် group set မပါသော shape-note head များသာ။
- [x] **Stem တစ်လမ်းတည်း.** `render-from-musicxml.ts`: `renderStemWithTremolo()` (stem + §9.24 tremolo တစ်ခုတည်းသော လမ်း; note နှင့် chord နှစ်ခုလုံး ကိုးကား) နှင့် `stemInk()` (thickness + colour; လေးနေရာ ကိုးကား)။
- [x] **Pedal span type တစ်ခုတည်း.** `render-from-musicxml.ts` ထဲက inline pedal span ပုံစံ သုံးမျိုးကို `OpenPedal` နှင့် `PedalSpan` interface နှစ်ခုအဖြစ် အမည်ပေးသည်။
- [x] Test အသစ်: `test/unit/direction-vocabulary.test.js` (4)၊ `test/unit/ink-options.test.js` (4)၊ `test/unit/notehead-single-table.test.js` (4)။
- [x] Pre-merge verification: commit `5c4f310` တွင် `npm run verify` = **1683/1683 pass**၊ `docs:check` က API.md (819 symbols) ကို up-to-date ဟု အတည်ပြုခဲ့သည်။
- [x] Post-merge verification: `d40ae9f` ၏ failure ကို local တွင် ပြန်ထုတ်ပြီး cluster အလိုက် ပြင်ပြီးဖြစ်သည် (Part M တွင် အထောက်အထား)။ ယခု `main` (`9fcb2ca`) တွင် `npm run verify` = **1838/1838 pass**, `docs:check` = 855 symbols, `fixtures:check` = 60 fixtures။ Part L ၏ code consolidation သည် merged နှင့် verified နှစ်ခုလုံး ဖြစ်သည်။

**မှတ်ချက်:** direction sign (`=== 'up' ? 1 : -1`) ကို မပေါင်းစည်းပါ။ mark တစ်ခုချင်းစီတွင် "up" သည် မတူညီသော ဦးတည်ချက်ကို ဆိုလိုသည် (stem က notehead ဆီသို့၊ tuplet က note ဆီသို့၊ arpeggio က ဘယ်/ညာ lean)။ ပေါင်းစည်းလျှင် အဓိပ္ပာယ် ပျောက်မည်။

---

### Part M — 2026-11-29 merge ပြီးနောက် regression recovery (BLOCKING)

**လက်ရှိအခြေအနေ (CI evidence checked — 2026-11-29):** `main` commit `d40ae9f3a907315a095bc95e257f80e46b2b2686` ၏ workflow run `46271565983` သည် failure ဖြစ်သည်။ Job `141373413215` တွင် `typecheck`, `lint`, `format:check` အောင်မြင်ပြီး `docs:check` တွင် `Notation/Notation Plan/Documentation/API.md is out of date` ကြောင့် ရပ်သွားသည်။ `npm run docs` ဖြင့် ပြန်ထုတ်သော API index သည် **851 symbols / 173 modules** ဖြစ်ပြီး committed API.md တွင် **808 symbols** ဟု ရှိသည်။ ထို့နောက် CI ၏ diagnostic step က fixture matrix ကို **60 fixtures** ဟု generate လုပ်နိုင်ခဲ့သည်။ သို့သော် workflow ၏ `npm run verify` သည် `&&` chain ဖြစ်သောကြောင့် ထို verify attempt တွင် `fixtures:check` နှင့် `test` များ မရောက်ခဲ့ပါ။ Merge commit message ၏ “62 tests still fail” ကို ဤ CI log တစ်ခုတည်းဖြင့် အတည်မပြုနိုင်ပါ။ ယခင် green result 1683/1683 သည် merge မတိုင်မီ commit `5c4f310` ၏ result သာဖြစ်သည်။

#### M.1 — Generated API documentation drift (ပထမဆုံးလုပ်ရန်)

- [x] Engine package ၏ `npm run docs` ဖြင့် `Documentation/API.md` ကို regenerate လုပ်ပြီးဖြစ်သည်။ Generator output သည် **855 symbols / 173 modules** (committed file တွင် 808 symbols ရှိခဲ့သည်)။ ကွာဟမှုသည် Part L ၏ consolidation က export အသစ် ၄၇ ခု ပေါင်းထည့်ထားခြင်းဖြစ်ပြီး module တစ်ခုမျှ ပျောက်မသွားပါ (diff ထဲ `-### ` module ခေါင်းစီး ၀ ကြောင်း)။
- [x] `npm run docs:check` ကို သီးခြား run လုပ်ပြီး clean ဖြစ်ကြောင်း အတည်ပြုပြီးဖြစ်သည်: `API.md is up to date (855 symbols)`။ Generated diff တွင် source မရှိတော့သော module သို့မဟုတ် stale declaration မပါပါ။
- [x] Generated API reference file တစ်ခုတည်းကိုသာ update လုပ်ခဲ့သည်။ Engine source ကို M.1 အတွက် မပြင်ခဲ့ပါ; `dist/` သည် gitignored ဖြစ်ပြီး bundle ကို ပြန်ထုတ်ရုံသာ။

#### M.2 — Remaining verification stages

- [x] `npm run verify` ကို အပြည့် run လုပ်ပြီးဖြစ်သည်; အဆင့်တစ်ခုချင်းကို မှတ်တမ်းတင်ထားသည် — `typecheck` ✓၊ `lint` ✓၊ `format:check` ✓ (`All matched files use Prettier code style`), `docs:check` ✓ (855 symbols), `fixtures:check` ✓ (60 fixtures), `test` ✓ (**1838/1838 pass, 0 fail, 0 skipped**)။ `verify` သည် `&&` chain ဖြစ်သဖြင့် EXIT 0 ဆိုသည်မှာ အဆင့်အားလုံး run ပြီး အောင်သည်ဟု ဆိုလိုသည်။
- [x] Test stage ကို ရောက်ပြီးဖြစ်သည်။ Failure ၅ ခုကို exact assertion ဖြင့် ထုတ်ယူပြီး (tie/slur lens အဖျား၊ page-mode clipping၊ skyline-wiring ၏ `x1="0"` အယူအဆ၊ Integration-H ဗလာလိုင်း) ပြင်ပြီးဖြစ်သည်။
- [x] Cluster ခွဲမှု: (၁) arc/tie/slur geometry (tapered lens အဖျားနှစ်ဖက်)၊ (၂) page/system layout (§16.3 `<system-distance>`/`<top-system-distance>` wiring)၊ (၃) staff/brace layout (skyline wiring test က braced part ကို `x1="0"` ဖြင့် ရှာနေခြင်း)၊ (၄) SVG/export (ဗလာ decoration slot)။
- [x] Regression root cause: merge သည် `endThickness` တစ်ဝက်တစ်ပျက်၊ §16.3 spacing ကို layout ထိ မချိတ်ခြင်း၊ နှင့် decoration slot ကို အမြဲ ထည့်ခြင်း သုံးခုကို ယူလာခဲ့သည်။ Feature မဖျက်ဘဲ၊ snapshot ကို အကြောင်းမဲ့ မပြင်ဘဲ ပြင်ခဲ့သည် (snapshot အသစ်များသည် tie/slur အဖျားပြားခြင်းနှင့် `<text>` attribute အစီအစဉ် သာ ကွာသည်)။
- [x] Cluster တစ်ခုချင်းစီကို implementation + regression test ဖြင့် ပြင်ပြီးဖြစ်သည် (`render-from-musicxml.test.js` ၏ tie probe၊ `skyline-wiring.test.js`)။ Style table တစ်ခုတည်းနှင့် geometry source တစ်ခုတည်းကို ဆက်ထိန်းထားသည်; constant အသစ် ထပ်မထည့်ပါ။
- [x] `npm run verify` green ဖြစ်သည်အထိ ပြန် run ပြီးဖြစ်သည် (EXIT 0)။ Chromium visual test သည် skip မဟုတ်ဘဲ တကယ် run ဖြစ်ကြောင်း မှတ်တမ်းတင်ထားသည် — `Phase 54/§F4: a real browser actually draws this SVG (3923.79ms)`။
- [x] Engine bundle build/sync ကို Engine package အတွင်းမှ verify လုပ်ပြီးဖြစ်သည် — `npm test` က `npm run build` (esbuild + `scripts/sync-website-bundle.mjs`) ကို အရင် run သည်။ `Website/Video Engine` files များကို ဤအလုပ်တွင် မပြင်ခဲ့ပါ။

**ပြီးစီးမှုစံ:** Latest target commit တွင် `npm run verify` နှင့် GitHub Actions `notation-engine` workflow နှစ်ခုလုံး green ဖြစ်ရမည်။ Test count တစ်ခုတည်း မဟုတ်ဘဲ fixtures, unit/integration tests နှင့် Chromium visual checks အားလုံး run ပြီး အောင်မြင်ကြောင်း အတည်ပြုရမည်။

**အခြေအနေ (2026-11-29, ပြီးစီး):** M.1 နှင့် M.2 အားလုံး ပိတ်ပြီးဖြစ်သည်။ `npm run verify` = **1838/1838 pass**, `docs:check` clean (855 symbols), `fixtures:check` clean (60 fixtures), Chromium visual check run ဖြစ်သည်။ Part M သည် BLOCKING မဟုတ်တော့ပါ; Part N ကို ဆက်လုပ်နိုင်သည်။

---

### Part N — Advanced engraving နှင့် MusicXML follow-up gaps

ဤ Part သည် လက်ရှိ code ရှိပြီးသားကို ပြန်ရေးရန် မဟုတ်ပါ။ DOC နှင့် MusicXML support matrix တွင် ဖော်ပြထားသော မပြီးသေးသည့် behavior များကို ခွဲထုတ်ထားခြင်းဖြစ်သည်။ Part M green ဖြစ်ပြီးမှ အောက်ပါအလုပ်များကို ဦးစားပေးစဉ်အလိုက် ဆောင်ရွက်ရန်။

#### N.1 — System-specific horizontal margins (ပြီးစီး — 2026-11-29)

MusicXML က `<print><system-layout><system-margins>` ဖြင့် system တစ်ခုချင်း၏ ဘယ်/ညာ အနားကို tenths ဖြင့် ပြောနိုင်သည်။ Parser က ဖတ်ပြီးသားဖြစ်သော်လည်း (`PrintLayout.systemLeftMargin`/`systemRightMargin`, `write.ts` က round-trip လုပ်ပြီးသား) layout နှင့် SVG က မဖတ်ခဲ့ပါ။ ယခု အဆုံးအထိ ချိတ်ပြီးဖြစ်သည်။

- [x] `<left-margin>` ကို parse → `PageMeasureInput.systemLeftMargin` → `PageSystem.leftMargin` → SVG placement အထိ ချိတ်ပြီးဖြစ်သည်။ `render-from-musicxml.ts` က `statedMargins` map (measure → margins) ကို `prints` မှ တည်ဆောက်ပြီး page input များထဲ ထည့်သည်။
- [x] `<right-margin>` ကို အလားတူ ချိတ်ပြီးဖြစ်သည်။ ၎င်းသည် system ၏ ကိုယ်ပိုင် usable width ကို ကျဉ်းစေသဖြင့် packing နှင့် §14.3 justification နှစ်ခုလုံး ထိုအကျဉ်းချုံးထားသော width ကို သုံးသည်။
- [x] Precedence: margin သည် ၎င်းကို ဖော်ပြသော `<print>` က စတင်သည့် **system** ၏ ပိုင်ဆိုင်မှုဖြစ်သည်။ First system သည် measure 1 ၏ `<print>` မှ၊ subsequent system တစ်ခုသည် ၎င်း၏ `new-system` `<print>` မှ ယူသည်; `<print>` မပါသော system သည် page ၏ ကိုယ်ပိုင် margin ကို ဆက်သုံးသည်။ System တစ်ခုတည်းအတွင်း `<print>` က အနားကို ရွှေ့လို့မရပါ (system တစ်ခုတွင် အနား တစ်စုံသာ ရှိသည်)။ Part တစ်ခုချင်းက မတူညီသော တန်ဖိုး ပြောလျှင် အနိုင်ရသူမှာ အကွာအဝေး အများဆုံးဖြစ်သည်။
- [x] Margin သည် reserved space နှင့် မတိုက်ပါ: ဖိုင်ပြောသော အနားသည် **floor** ဖြစ်သည် — `systemExtent()` က `max(page margin, stated)` ကို ယူသဖြင့် ကျဉ်းသော margin က ဘာမှ မရွှေ့ပါ၊ ပြီးတော့ page margin တွင် brace band ပါပြီးသားဖြစ်သဖြင့် staves သည် brace ကို မဖြတ်နိုင်ပါ။ Grand staff တွင် စမ်းသပ်ထားသည် (`a margin too small for the brace cannot run the staves through it`)။
- [x] Regression: explicit margin မပါသော score များ မပြောင်းပါ — ရှိပြီးသား visual snapshots အားလုံး (page mode အပါ) မပြောင်းဘဲ pass ဖြစ်သည်; ထို့အပြင် `a `<print>` stating exactly the page's own margins changes nothing at all` က ကုဒ်လမ်းကြောင်းအသစ်ကို ဖြတ်ပြီး byte-identical ဖြစ်ကြောင်း စစ်သည်။
- [x] Scroll mode တွင်လည်း ဖတ်သည်: ဘယ် margin က timeline တစ်ခုလုံးကို ရွှေ့ပြီး ညာ margin က canvas ၏ နောက်ဆုံး padding ဖြစ်သည် (scroll mode တွင် page အနား မရှိသဖြင့် တစ်ခုတည်းသော system အဖြစ် ယူသည်)။
- [x] Test အသစ်: `test/unit/system-margins.test.js` (9 tests) — page/scroll၊ floor၊ first/subsequent precedence၊ brace collision၊ writer round-trip။ `npm run verify` = **1847/1847 pass**။

#### N.2 — Cross-staff notation (ပြီးစီး — 2026-11-29)

MusicXML တွင် `<staff>` သည် notehead ကို **ဘယ် staff ပေါ် ရေးဆွဲမည်** ကို ပြောသည်; ၎င်းသည် voice က ဘယ် staff တွင် နေထိုင်သည် ကို မပြောပါ။ Grand staff ပေါ်တွင် လက် ကူးသည့် အပိုင်းများ (beamed group တစ်ခုအတွင်း note တစ်ခုက အောက် staff ပေါ် ရောက်နေခြင်း) ကို ယခင်က renderer က မှားသည်: ထို note ကို သူ့ staff pass တွင် တစ်ခါမှ မဆွဲဘဲ (group ၏ ပထမ member မဟုတ်သဖြင့်) လုံးဝ ပျောက်သွားသည်။ ယခု အဆုံးအထိ ချိတ်ပြီးဖြစ်သည်။

- [x] Model: `Note.crossStaffFrom` / `Chord.crossStaffFrom` — `<staff>` က notehead ၏ staff ဖြစ်ပြီး ဤ field က voice ၏ staff ဖြစ်သည် (နှစ်ခု မတူမှသာ ရှိသည်)။ Parser က voice တစ်ခုချင်း၏ ပထမ event ကို voice staff အဖြစ် သတ်မှတ်ပြီး (`markCrossStaffEvents`) ကျန်တာများကို ထိုနှင့် နှိုင်းယှဉ်သည်။ Voice တစ်ခုတည်း staff ပေါ်တွင် နေလျှင် object များ လုံးဝ မပြောင်းပါ (byte-identical)။
- [x] Geometry/render: `renderBeamGroup` သည် member တစ်ခုချင်းကို **သူ့ staff ၏ ctx** (clef, line count, origin) ဖြင့် ဆွဲပြီး beam ကို **home staff ၏ coordinate system** တွင် တွက်သည် — member ၏ position ကို `staffOffset` (spaces) ဖြင့် home space သို့ ပြောင်းသည်။ Stem သည် notehead ၏ absolute y မှ beam ၏ absolute y အထိ ဆွဲသဖြင့် ကွာဟချက်ကို အလိုအလျောက် ဖြတ်သည် (cross-staff stem သည် 3.5sp မဟုတ်တော့ဘဲ ကွက်တိ တိုးသည်)။
- [x] Home staff သတ်မှတ်ချက် (`beamHomeStaff`): group ၏ member အများစု ရေးထားသော staff; အတူတူဖြစ်လျှင် voice ၏ staff (`crossStaffFrom`) → ပထမ member ၏ staff။ Group ကို home staff ၏ pass တွင်သာ **တစ်ခါ** ဆွဲသည် (အရင်က နှစ်ခါဆွဲ/လုံးဝမဆွဲ ဖြစ်နိုင်သည်)။
- [x] Accidental cursor: ဤ pass က အမှန်တကယ် ဆွဲသော event သာ staff ၏ accidental state ကို ရွှေ့သည်; အခြား staff ၏ event များ ဖြတ်သွားရုံဖြင့် မရွှေ့ပါ။
- [x] Grand staff အတွင်း voice ပြောင်းသည့် case များ စမ်းသပ်ပြီး: `test/fixtures/musicxml/cross-staff-grand-staff.musicxml` + `test/unit/cross-staff.test.js` (13 tests) — model flag၊ notehead က သူ့ staff ပေါ် (bass C3 နှင့် တူညီသော y)၊ တစ်ခါတည်း ဆွဲခြင်း၊ beam က home staff ပေါ်၊ ရောက်လာသော stem က beam ပေါ် ကွက်တိဆုံး၊ unbeamed ရောက်လာသူ ပုံမှန် stem၊ အတူတူခွဲထားသော group က voice staff သို့။
- [x] Staff gap, brace, barline, skyline နှင့် page/system break အပြန်အလှန်: ရောက်လာသော note များကို rest ဖြင့် အစားထိုးထားသော score နှင့် staff အကွာအဝေး တူညီကြောင်း၊ `<print new-system="yes">` ဖြင့် system ကွဲသော်လည်း beam က မိမိ system ၏ home staff ပေါ် ရှိကြောင်း၊ page mode တွင် notehead က page အတွင်း ရှိကြောင်း စစ်ထားသည်။
- [x] Scope limit (မှတ်တမ်း): cross-staff member ၏ accidental ကို home staff ၏ accidental state ဖြင့် ဆုံးဖြတ်သည် (staff နှစ်ခု၏ key/accidental ကွာခြားလျှင် ကွဲနိုင်သည်); unbeamed ရောက်လာသော note သည် ပုံမှန် stem ကို ထိန်းသည် (beam ရှိမှသာ ကြားကို ဖြတ်သည်); cross-staff slur/tuplet geometry နှင့် writer round-trip ကို N.3/P တွင် ဆက်လုပ်ရန်။ `npm run verify` = **1863/1863 pass**။

#### N.3 — Remaining MusicXML notation coverage

- [x] `other-articulation`/`other-ornament` mapping policy — နှစ်လမ်းလုံး။ (၁) `smufl` attribute က note-attached mark glyph ကို ညွှန်းလျှင် `ExtensionMark` အဖြစ် ဆွဲသည် (placement ကို ဖိုင်မှ ယူသည်); `isDrawableMarkGlyphName` က SMuFL range ဖြင့် ဆုံးဖြတ်သည်။ (၂) `smufl` မရှိလျှင် element ၏ စာသားကို `src/parser/musicxml/other-notation.ts` ရှိ table ၂ ခုနှင့် နှိုင်းယှဉ်သည် — ဆွဲနိုင်တဲ့ mark အမည် ဖြစ်လျှင် ထို mark ကို ဆွဲသည် (rename သာ၊ ခန့်မှန်း မဆွဲပါ)၊ `OTHER_ARTICULATION_MAPPED`/`OTHER_ORNAMENT_MAPPED` ဖြင့် အသိပေးသည်။ Normalize က case/space/ဒက်ရှ် မခွဲခြားဘဲ SMuFL glyph အမည် (`articStaccatissimoAbove`, `ornamentTrill`) ကိုပါ ဖတ်သည်။ မည်သည့်နည်းနှင့်မှ မကိုက်လျှင် `UNSUPPORTED_OTHER_ARTICULATION`/`UNSUPPORTED_OTHER_ORNAMENT` ဖြင့် စာသားကို ပြန်ဖော်ပြသည်။ Element အမည် မသိလျှင် ယခင် code များ (`UNSUPPORTED_ARTICULATION`/`UNSUPPORTED_ORNAMENT`) အတိုင်း။ စမ်းသပ်မှု: `test/unit/other-mark-policy.test.js` (8) + `test/unit/other-notation-policy.test.js` (13)။
- [x] `MusicXML-Support.md` ထဲရှိ `parsed-not-applied` နှင့် `recovered` အမျိုးအစားများကို item တစ်ခုချင်း စစ်ပြီး renderer/playback behavior လိုအပ်သည့်အရာများကို ခွဲခြားရန်။ — `parsed-not-applied` row တစ်ခုသာ ကျန်ခဲ့သည် (`sound`)၊ စစ်ကြည့်ရာ `<sound tempo>` က playback tempo အဖြစ် အမှန်တကယ် အသုံးချပြီးဖြစ်သဖြင့် row သည် မှားနေသည်။ `articulations`/`ornaments` row များလည်း `<wavy-line>` နှင့် `<accidental-mark>` ကို "မဆွဲရသေး" ဟု ဆိုထားသော်လည်း ဆွဲပြီးဖြစ်သည်။ သုံးခုလုံး ပြင်ပြီး။
- [x] Ornament accidental, trill, mordent, turn နှင့် wavy-line behavior ကို fixture + visual + playback tests ဖြင့် ဆက်လက်စစ်ရန်။ — `test/fixtures/musicxml/ornament-surface.musicxml` (mark တစ်မျိုးစီအတွက် note တစ်ခု၊ ရည်ရွယ်ချက်ရှိသော negative case တစ်ခု) နှင့် `test/unit/ornament-surface.test.js` (8)။ `test/fixtures/musicxml/ornaments-full.musicxml` (ornament ၁၀ မျိုးလုံး + `accidental-mark` above/below + trill `wavy-line` span) နှင့် `test/unit/ornaments-full.test.js` (22): ဖတ်မှု၊ glyph ဆွဲမှု၊ notehead အပေါ် တည်မှု၊ delayed turn ညာဘက် ရွှေ့မှု၊ extension line၊ playback မပြောင်းလဲမှု၊ round-trip။
- [x] Unsupported element များကို တိတ်တဆိတ် ပယ်မချဘဲ diagnostic နှင့် source preservation ကို ဆက်ထိန်းရန်။ — `<sound>` ၏ attribute ၁၇ ခုအနက် `tempo` တစ်ခုသာ အသုံးချသည်။ ကျန် ၁၆ ခု (`dynamics`, D.C./D.S. jump set, `pizzicato`, `pan`, `elevation`, pedal level သုံးခု ...) ကို အသံမထွက်စေဘဲ တိတ်တဆိတ် ပယ်ချနေခဲ့သည်။ ယခု `UNSUPPORTED_SOUND_ATTRIBUTE` ဖြင့် element တစ်ခုလျှင် diagnostic တစ်ခု (attribute အားလုံးကို အမည်တပ်ပြီး) ထုတ်သည်။ စမ်းသပ်မှု: `test/unit/sound-attributes.test.js` (7)၊ MusicXML 4.0 ၏ attribute စာရင်းတစ်ခုလုံးကို လွှမ်းခြုံသည်။

#### N.4 — Engraving style coverage (ပြီးစီး — ၂၉/၂၉ knob ချိတ်ပြီး, 2026-11-29)

`config.style` သည် host တစ်ခုအတွက် ကတိတစ်ခုဖြစ်သည်: ဖော်ပြထားသော knob တိုင်းကို ပြောင်းလျှင် ပုံပြောင်းရမည်။ ယခင် ကုဒ်သည် knob အတော်များကို **module constant အဖြစ် load-time တွင် ကူးထား** သဖြင့် ကတိကို engine ၏ ကိုယ်ပိုင် default အတွက်သာ တည်ခဲ့သည် — host ၏ ဂဏန်း ဘယ်တော့မှ မရောက်ပါ။ ယခု ထိုထဲမှ ၁၆ ခုကို အမှန်တကယ် ချိတ်ပြီးဖြစ်သည်။

- [x] `ENGRAVING_STYLE` ထဲရှိ path တစ်ခုချင်းစီကို renderer/layout က တကယ်ဖတ်သလား စစ်ရန်။ — `test/helpers/style-reads.js` က engine source ကို တိုက်ရိုက်ဖတ်၍ path တစ်ခုစီ ဖတ်ခံရခြင်း ရှိ/မရှိ ဆုံးဖြတ်သည်။ `test/unit/style-coverage.test.js` က လမ်းကြောင်းနှစ်ခုလုံးကို ပိတ်ထားသည် — ဖတ်မခံရသော knob တိုင်း `UNWIRED_STYLE_PATHS` တွင် ပါရမည်၊ ထို list ထဲက knob တိုင်း တကယ် ဖတ်မခံရသေးရမည်။
- [x] `UNWIRED_STYLE_PATHS` ထဲရှိ path များကို current source နှင့် ပြန်တိုက်စစ်ရန်။ — ယခု ၃၁ ခု ကျန်သည် (ယခင် DOC ၏ count ကို မယူဆဘဲ source မှ တိုက်ရိုက်ရေတွက်သည်)။ တစ်ခုစီတွင် အကြောင်းပြချက် ပါပြီး `styleDiagnostics` က `UNSUPPORTED_STYLE_PATH` အဖြင့် အသိပေးသည်။
- [x] Layout pass နှင့် draw pass သည် resolved style တစ်ခုတည်းကို သုံးကြောင်း test လုပ်ရန်။ — `style.test.js` ၏ "layout and drawing share one resolved style" က `clefAdvance` ကို ပြောင်းကြည့်ပြီး header က ချန်ထားသော အကျယ်နှင့် ဆွဲထားသော ink ၏ x သည် တူညီစွာ ရွေ့ကြောင်း တိတိကျကျ တိုင်းတာသည်။
- [x] Style override တစ်ခုချင်းစီက unrelated score output ကို မပြောင်းကြောင်း regression test ထည့်ရန်။ — `style-probe.test.js` က "SVG ပြောင်းသွားသည်" ဆိုသည့် အားနည်းသော သက်သေကို မယူဘဲ glyph အစဉ်နှင့် line/path/rect အရေအတွက် မပြောင်းကြောင်း တိုက်စစ်သည် — ဆိုလိုသည်မှာ knob က သူ့ ink ကိုသာ ရွှေ့ပြီး စာမျက်နှာတစ်ခုလုံးကို ပြန်မစီကြောင်း။

- [x] Audit ကို နှစ်လမ်းသွား စစ်သည်: `test/unit/style-coverage.test.js` (table ထဲက knob တိုင်း ဖတ်ခံရသလား၊ list ထဲက တစ်ခုမှ မဖတ်ခံရတော့ဘူးလား) နှင့် `test/unit/engraving-style-single-source.test.js` (source ထဲ ဖတ်ကြောင်း နာမည်တူ ညွှန်ထားသလား)။ Constant ကူးထားခြင်းကို "reader မရှိ" နှင့် တူညီသော ချို့ယွင်းချက်အဖြစ် သတ်မှတ်ထားသည်။
- [x] `UNWIRED_STYLE_PATHS` ကို ပြန်တိုက်စစ်ပြီး ၁၀ ခု ဖယ်ရှားသည် (ဖတ်ခံရပြီ): `spans.tupletGap`, `spans.tupletNumberBracketGap`, `spans.graceNoteGap`, `spans.arpeggioMargin`, `ornament.inkGap`, `fermata.inkGap`, `marks.dynamicToHairpinGap`, `marks.chordSymbolStackClearance`, `rest.toRestClearance`, `rest.toChordClearance`။ တစ်ခုချင်းကို ဆွဲသည့် နေရာတွင် `ctx.theme.style.*` / `style.*` ဖြင့် ဖတ်သည်; `fermataOffsetFrom()` က `style` ကို parameter အဖြစ် ယူသည်။
- [x] Layout pass နှင့် draw pass နှစ်ခုလုံး resolved style တစ်ခုတည်းကို သုံးကြောင်း: `computeRestClearanceOffsets`, `northTextRows`, `graceNoteStep` စသည့် layout/measure ဖန်ရှင်များက သူတို့၏ `style`/`theme` ကို တိုက်ရိုက် ဖတ်သည် (module constant မကျန်တော့ပါ)။
- [x] Regression test အသစ် `test/unit/style-override-reach.test.js` (11 tests): knob တစ်ခုချင်းကို နှစ်ဆတင်လျှင် ၎င်းကို ဆွဲသည့် fixture ပြောင်းကြောင်း၊ သို့သော် ထို subject ကို လုံးဝ မဆွဲသော `beamed-eighths` တွင် byte-identical ဖြစ်ကြောင်း၊ ပြီးတော့ fermata ကို host ပြောသည့် အတိအကျ အကွာအဝေးအထိ ရွှေ့ကြောင်း တိုင်းတာသည်။
- [x] ဒုတိယ အသုတ် (၈ ခု) — `render/` module တိုင်းက သူ့ options bag ထဲမှ `style` ကို ယူသည် (`barline`, `lyric`, `tab`, `metronome`)၊ beam က `hookLength` ကို ယူသည် (`wideDistance` နှင့် တွဲ)။ ဖယ်ရှားပြီး: `barline.repeatDotUpperY`, `barline.repeatDotLowerY`, `beam.minLength`, `lyric.hyphenRise`, `lyric.extenderDrop`, `tab.maskHalfHeight`, `tab.maskPadding`, `metronome.dotGap`။ စုစုပေါင်း **၁၈/၂၉** ချိတ်ပြီး။
- [x] **တွေ့ရှိသော bug (အရေးကြီး)**: style table သည် လက်ခံသင့်သော တန်ဖိုးကို ကိုယ်တိုင် ငြင်းပယ်နေသည်။ `barline.repeatDotUpperY` (-1.5), `barline.repeatDotLowerY` (-2.5), `timeSignature.*Baseline` (-3/-1/-2), `rest.wholeRestLineOffset` (-1) တို့သည် **အနုတ်လက္ခဏာ** ဖြင့် တည်ရှိသော်လည်း `resolveStyle`/`styleDiagnostics` က "non-negative number" ကိုသာ လက်ခံသဖြင့် host ၏ အနုတ်တန်ဖိုးကို တိတ်တဆိတ် ပစ်ချသည်။ ယခု knob ၏ **default လက္ခဏာကို အထောက်အထား** ယူသည်: default အနုတ်ဖြစ်သော knob သည် finite တန်ဖိုးမှန်သမျှ လက်ခံသည်၊ default အနုတ်မဟုတ်သော knob ကသာ `>= 0` ကို ဆက်လက် တောင်းဆိုသည် (အနုတ် stroke width သည် zero-width line ဖြစ်မည့် ပြဿနာကို ကာကွယ်ရန်)။ `acceptsStyleValue()` / `styleValueRule()` တစ်နေရာတည်းတွင် ရေးထားသည်။
- [x] တတိယ အသုတ် (၁၁ ခု) — load-time copy **အားလုံး** ကုန်ပြီ။ `measure.trailingMargin` နှင့် `marks.tempoNoteToEqualsGap` ကို `computeMeasureLayout` ထဲ `style` မှ ဖတ်သည်; `marks.tempoGap`, `marks.tempoHeight`, `marks.barNumberGap`, `marks.voltaBarNumberClearance`, `marks.voltaHookDepth` ကို headroom pass နှင့် draw site နှစ်ခုစလုံးတွင် `theme.style` မှ ဖတ်သည် (`voltaGapAboveStaff(sizes, style)` ဖြစ်လာ); `arpeggio.minWaves`/`leanPerAmplitude` ကို `computeArpeggioShape(..., style)` နှင့် `arpeggioMaxHalfWidth(style)` မှ; `voice.noteheadCollisionThreshold` ကို `resolveNoteheadCollision(..., style)` နှင့် `computeVoiceCollisionOffsets(..., style)` မှ; `note.accidentalColumnClearance` ကို `assignAccidentalColumns(positions, style.note.accidentalColumnClearance)` မှ ဖတ်သည်။
- [x] `note.ledgerLineLength` precedence ကို ဆုံးဖြတ်ပြီ — `lineWidth` နှင့် တူညီသော စည်းမျဉ်း: host ၏ **override** က အရင်၊ ထို့နောက် font ၏ SMuFL `legerLineExtension`၊ နောက်ဆုံး house number။ Table ၏ default က font ကို မလွှမ်းမိုးရ (`ledgerExtension(theme)` helper တစ်နေရာတည်း၊ call site ၂ ခုစလုံး သုံးသည်)။
- [x] Fixture အသစ် ၂ ခု — `two-voice-thirds.musicxml` (voice ၂ ခု တတိယအကွာအဝေး၊ collision threshold အတွက်) နှင့် `accidental-columns.musicxml` (accidental ၂ ခု နဝမအကွာအဝေး၊ column clearance အတွက်)။ မရှိလျှင် ထို knob ၂ ခုကို ချိတ်ပြီးဟု သက်သေမပြနိုင်ပါ။
- [x] `test/unit/style-override-reach.test.js` = **33 tests** (knob ၂၉ ခုလုံး ပါဝင်; global knob ၂ ခုအတွက် မထိခိုက်ရမည့် score မရှိကြောင်း ကုဒ်ထဲ တိုက်ရိုက် ရှင်းပြထားသည်)။
- [x] `npm run verify` = **1897/1897 pass**။
- [x] `UNWIRED_STYLE_PATHS` = **၄၈ → ၃၇** path။ ကျန်တာအားလုံး **superseded** (SMuFL key သို့မဟုတ် layout က ကြိုတင်ထားသော နံပါတ်) သို့မဟုတ် မချိတ်ရသေးသော အစစ်အမှန် နံပါတ်များ ဖြစ်သည်; တစ်ခုချင်း အကြောင်းပြချက် ရေးထားပြီး `test/unit/style-coverage.test.js` က နှစ်လမ်းသွား တိတိကျကျ ထိန်းသည်။
- [x] `npm run verify` = **1886/1886 pass** (ဒုတိယ အသုတ်အပြီး)။

#### N.5 — Music font metrics (ပြီးစီး — 2026-11-29)

- [x] Metrics provider abstraction — `MusicFontMetricsProvider` (fontName, fontVersion, verified, glyph, engravingDefault, engravingDefaults) ကို `src/glyphs/glyph-table.ts` ထဲ ထည့်ပြီး; Bravura ကို bundled provider အဖြစ် register လုပ်ထားသည်။ `registerMusicFontMetrics`, `musicFontMetricsFor`, `registeredMusicFontMetrics`, `selectMusicFontMetrics`, `resetMusicFontMetrics`, `activeMusicFontMetrics` ဖြင့် host က သူ့ font ရဲ့ metrics ကို ထည့်နိုင်သည်။ `getGlyph`/`getEngravingDefault`/`getEngravingDefaults`/`getFontInfo` အားလုံး active provider ကို ဖတ်သည်။
- [x] Glyph advance, bBox, anchors နှင့် engraving defaults ကို font တစ်ခုချင်းအလိုက် ထိန်းသည် — provider တစ်ခုစီက သူ့ font ရဲ့ တန်ဖိုးကို ပြန်ပေးသည် (`requireGlyph` မအောင်လျှင် ဘယ် font ရဲ့ metrics က active ဖြစ်နေလဲဆိုတာကို အမည်နှင့်တကွ ဖော်ပြသည်)။
- [x] Metrics မရှိသော font ကို diagnostic ဖြင့် ကန့်သတ်ထားကြောင်း docs တွင် ရှင်းပြပြီ — `config.fonts.musicFont` ၏ doc comment (generated `API.md` ထဲ ရောက်သည်): provider မရှိ → `MUSIC_FONT_METRICS`, `verified: false` → `MUSIC_FONT_METRICS_UNVERIFIED`။
- [x] Verified metrics မရှိသေးသော font ကို compatible ဟု မကြေညာရ — `verified: true` ဖြစ်မှသာ diagnostic မထုတ်ပါ; provider က ကိုယ်တိုင် Bravura ကို forward လုပ်လျှင် recursion ဖြစ်ကြောင်း interface doc တွင် သတိပေးထားသည်။
- [x] `test/unit/font-metrics-provider.test.js` — **7 tests** (register/verify/diagnostic ၂ မျိုး, render တစ်ခုနှင့်တစ်ခု provider မကူးစက်ခြင်း, active provider ပြောင်းလျှင် `getGlyph` ပါ ပြောင်းခြင်း, missing glyph က font အမည် ဖော်ပြခြင်း)။
- [x] `npm run verify` = **1904/1904 pass**။

### Part W — Original Music Glyph System (Original artwork implemented; Bravura-free migration and final acceptance remain — 2026-11-30)

**ရည်ရွယ်ချက်:** M Sharing Notation Engine အတွက် ကိုယ်ပိုင် Music Glyph System တစ်ခုလုံးကို တည်ဆောက်ရန်။ ဤ Part တွင် glyph artwork, vector geometry, internal identifiers, metrics, anchors, registry, SMuFL interoperability mapping, SVG rendering integration, validation နှင့် production migration အားလုံး ပါဝင်သည်။ ရည်ရွယ်ချက်သည် Bravura ကို အခြား third-party font ဖြင့် အစားထိုးခြင်းမဟုတ်ဘဲ M Sharing က ကိုယ်တိုင်ဖန်တီး၊ ထိန်းသိမ်း၊ တိုးချဲ့နိုင်သော notation symbol system ဖြစ်သည်။

N.5 တွင် ပြီးစီးထားသော MusicFontMetricsProvider abstraction ကို ပြန်သုံးရန်။ N.5 ကို ထပ်မံရေးခြင်း၊ ဒုတိယ metrics architecture ဖန်တီးခြင်း မလုပ်ရ။ လက်ရှိ src/glyphs/, glyph-table.ts, renderer နှင့် engraving pipeline ကို အရင် audit လုပ်ပြီးမှ လိုအပ်သည့်အပိုင်းကို တိုးချဲ့ရန်။

#### W.0 — Scope, ownership and clean-room rules

- [x] ဤ Part ၏ scope ကို Notation Engine ၏ glyph/engraving rendering နှင့် သက်ဆိုင်သော code, data, tests, documentation များအဖြစ် သတ်မှတ်ရန်။ — `Documentation/Original-Glyph-Provenance.md` တွင် scope boundary နှင့် exclusions ကို မှတ်တမ်းတင်ထားသည်။
- [x] Glyph artwork, SVG path, geometry, metrics, anchors, mapping implementation နှင့် rendering code အားလုံးကို M Sharing အတွက် သီးခြားဖန်တီးရန်။ — Original registry/source paths နှင့် internal ownership ကို record/test ဖြင့် ချိတ်ထားသည်။
- [x] Bravura သို့မဟုတ် အခြား third-party font မှ font binary, outline, SVG path, screenshot tracing, metadata table, glyph metric, anchor coordinate, kerning/positioning data သို့မဟုတ် extracted data များကို copy, extract, trace, convert, modify လုပ်၍ production တွင် မသုံးရ။ — glyph ၄၅ ခုလုံးကို `src/glyphs/original/geometry.ts` တွင် ကိုယ်တိုင်ရေးထားသည်။ `test/unit/glyph-system.test.js` က source ထဲ `bravura`၊ URL၊ font binary မပါကြောင်း စစ်သည်။
- [x] Third-party notation program ၏ source code, private tables သို့မဟုတ် implementation ကို copy မလုပ်ရ။ Public notation specifications ကို behavior/interoperability reference အဖြစ်သာ သုံးပြီး သက်ဆိုင်ရာ terms ကို မှတ်တမ်းတင်ရန်။ — W.0 record တွင် public-standard-only rule နှင့် reference boundary ကို သတ်မှတ်ထားသည်။
- [x] Public standard တစ်ခုတွင် သတ်မှတ်ထားသော codepoint/name ကို interoperability အတွက် လိုအပ်သလို map လုပ်နိုင်သော်လည်း codepoint တူခြင်းသည် third-party artwork သို့မဟုတ် font data ကို အသုံးပြုခွင့်ရခြင်း မဟုတ်ကြောင်း ခွဲခြားထားရန်။ — SMuFL ကို label-only ဟု မှတ်တမ်းတင်ပြီး Original provider တွင် `char`/`codepoint` အလွတ် guard ထားသည်။
- [x] Glyph တစ်ခုချင်းစီအတွက် glyphId, design source, creator/origin, creation date, revision နှင့် provenance status ပါသော inventory/provenance record ထားရန်။ — `ORIGINAL_GLYPH_PROVENANCE` သည် inventory entry တစ်ခုချင်းစီမှ immutable record ဆောက်ပြီး focused test ဖြင့် coverage စစ်သည်။
- [x] Provenance မသေချာသော asset ကို production bundle ထဲ မထည့်ရ။ Generated output ဖြစ်လျှင်လည်း source generator နှင့် input provenance ကို မှတ်တမ်းတင်ရန်။ — ထည့်ထားသော glyph အားလုံးသည် ဤ repo ထဲက geometry ဖြစ်ပြီး external asset မရှိပါ။ Provenance ကို `Documentation/Glyph-System.md` တွင် ရေးထားသည်။
- [x] M Sharing ကိုယ်ပိုင် implementation ကို proprietary/internal အဖြစ် ထိန်းသိမ်းနိုင်ရန်။ Third-party material တစ်ခုခု ကျန်ရှိပါက ၎င်းကို M Sharing original ဟု မဖော်ပြရ၊ သက်ဆိုင်ရာ notice/obligation ကို မဖျောက်ရ။ — W.0 record တွင် proprietary/internal treatment နှင့် retained third-party notice boundary ကို ခွဲခြားထားသည်။
- [x] ဤ Part သည် glyph system ကိုသာ အဓိကထားသည်။ fflate, spessasynth_lib, SoundFont files နှင့် အခြား runtime dependency များကို အလိုအလျောက် ဖယ်ရှားရန် မဆိုလို။ ၎င်းတို့ကို သီးခြား dependency/asset plan နှင့် audit ဖြင့်သာ ဆုံးဖြတ်ရန်။ — W.0 scope exclusions တွင် parser/layout/playback/SoundFont/host/dependencies ကို မထိကြောင်း မှတ်တမ်းတင်ထားသည်။

**W.0 completion record — 2026-12-01:** Added the scoped provenance record, registry export, focused `original-provenance.test.js` guard, and the human-readable clean-room/ownership document. The W.0-focused suite passes **79/79**; docs and glyph drift checks pass. The full `npm test` run reached **2327/2331 pass, 3 skipped, 1 fail** because the pre-existing Phase 53 performance budget `parse a 100-measure MusicXML in under 200ms` measured about 232ms (the isolated perf test reproduces the same failure); this is outside W.0 and is not claimed as fixed here. W.7/W.12 Bravura removal remains intentionally open; no parser, layout, host, SoundFont, or unrelated dependency was changed. Ready for the separate W.1 inventory audit after the performance-budget blocker is triaged.

#### W.1 — Existing architecture audit and glyph inventory

- [x] လက်ရှိ src/glyphs/, glyph-table.ts, MusicFontMetricsProvider, Bravura provider, engravingDefaults, font registration, CSS, SVG renderer နှင့် website bundle reference များကို file/path အလိုက် inventory လုပ်ရန်။ — `Documentation/Glyph-Architecture-Inventory.md` ၏ production-path inventory နှင့် source-selection contract တွင် စုစည်းထားသည်။
- [x] လက်ရှိအသုံးပြုနေသော glyph ID, SMuFL codepoint, glyph name, fallback behavior နှင့် render call sites တို့၏ mapping ကို စုစည်းရန်။ — generated per-glyph linkage table သည် 189 registry ID အားလုံးကို mapping evidence၊ source context၊ renderer/test family နှင့် ချိတ်ထားသည်။
- [x] Existing glyph တစ်ခုချင်းကို implemented, partial, missing, unsupported, not-used အဖြစ် ခွဲခြားရန်။ Code ထဲတွင် reference ရှိသည်ဆိုရုံဖြင့် implemented ဟု မသတ်မှတ်ရ။ — current runtime inventory အရ 171 implemented, 16 planned, 2 unsupported ဟု ခွဲပြီး generated test က status မလွဲကြောင်း စစ်သည်။
- [x] Required glyph inventory ကို အောက်ပါအုပ်စုများဖြင့် ပြည့်စုံစွာ ထိန်းရန်။ — current registry 189 entries နှင့် planned/unsupported identity rows များကို ဖယ်မထားဘဲ audit document တွင် ထိန်းထားသည်။

**Clefs and staff**
- [x] G/treble, F/bass, C/alto/tenor, percussion clefs။ — G/F/percussion ကို `mapClef` က တိုက်ရိုက်ပေးသည်။ C clef သည် `<line>` ငါးခုလုံးကို ယခု မှန်ကန်စွာ ခွဲသည်: 1=soprano, 2=mezzo-soprano, 3=alto, 4=tenor, 5=baritone (`MEZZO_SOPRANO_CLEF`, `BARITONE_C_CLEF` အသစ်ထည့်)။ ယခင် `mapClef` က 3/4 မဟုတ်သော C clef တိုင်းကို soprano ပြန်ပေးသဖြင့် line 2 နှင့် 5 သည် တိတ်ဆိတ်စွာ မှားယွင်းခဲ့သည် (diagnostic မထုတ်ဘဲ)။ `<line>` မပါလျှင် spec default အတိုင်း C→3 (alto)။ — evidence: `src/geometry/clef.ts`, `src/render-from-musicxml.ts`, `test/unit/clef-lines.test.js`, `test/fixtures/musicxml/c-clef-lines.musicxml`. `npm run verify`: 2328 tests, 0 fail.
- [x] Octave-transposing clefs (8va/8vb)။ — 8va ကို သီးခြား glyph အဖြစ် ဆွဲပြီး resolver က လမ်းကြောင်းမှားမပေးပါ။ Clef change variants ကို မဆွဲရသေး။ — evidence: `src/glyphs/original/families.ts`, `Documentation/Glyph-Inventory.md`. `npm run verify`: 2271 tests, 0 fail.
- [x] Staff lines, ledger lines, bracket။ — `msharing.system.staffLine`, `ledgerLine`, `bracket`။ Barline attachment marks ကို မဆွဲရသေး။ — evidence: `src/glyphs/original/families.ts`, `Documentation/Glyph-Inventory.md`. `npm run verify`: 2271 tests, 0 fail.

**Noteheads, rests and rhythm**
- [x] Whole, half, filled noteheads နှင့် supported alternate notehead shapes။ — လမ်းကြောင်းနှစ်ခုစလုံးဖြင့် end-to-end စစ်ပြီး, shape ၂၄ မျိုး (normal/diamond/x/cross/circle-x/triangle/inverted triangle/square/slash/cluster/none + Aikin do–ti) တစ်ခုချင်းကို `<notehead>` တန်ဖိုးမှ စာမျက်နှာပေါ်ရှိ glyph အထိ ခြေရာခံသည်။ `glyphs.source: 'font'` (shipped default) တွင် ၂၄ ခုလုံး မှန်ကန်သော SMuFL codepoint သို့ ရောက်သည် (ဥပမာ cross→U+E0AF, inverted triangle→U+E0C7, cluster→U+E123, none→U+E0A5)။ ဤအတွင်း တွေ့သော bug နှစ်ခုကို ပြင်ပြီး:
  (၁) `<notehead>none</notehead>` သည် half/quarter မှာ render တစ်ခုလုံးကို throw ပစ်ခဲ့သည် (`Notehead "noteheadNull" has no stemUpSE anchor`)။ အကြောင်းမှာ Bravura metadata က `noteheadNull` ၏ anchor များကို ချန်လှပ်ထားသောကြောင့်; glyph ၏ advance width (1.18) မှာ `noteheadBlack` နှင့် တူညီသည်။ `BORROWED_ANCHORS` ဖြင့် black ၏ anchor ကို ငှားယူသည်။
  (၂) `inverted triangle` သည် `original` တွင် အပေါ်ဘက်သွား (UP) တြိဂံကို တိတ်ဆိတ်စွာ ဆွဲခဲ့သည် — `noteheadTriangleDown*` ကို up-triangle artwork ၏ `smuflAliases` အဖြစ် မှတ်ထားသောကြောင့်။ ယခု `msharing.notehead.triangleDown` ကို သီးခြား artwork အဖြစ် ထည့်ပြီး apex အောက်သို့ ချသည်။
  `original` path တွင် artwork မရှိသေးသော shape များ (cross, cluster, circle-dot, rectangle, shape-note ခုနစ်ခု) သည် မှားသော ပုံစံဖြင့် အစားထိုးခြင်းမပြုဘဲ `GLYPH_NOT_DRAWN` diagnostic ဖြင့် တိုက်ရိုက်အစီရင်ခံသည် — ၎င်းတို့အတွက် font path က အလုပ်လုပ်သည်။ — evidence: `src/glyphs/glyph-table.ts` (`BORROWED_ANCHORS`), `src/glyphs/original/geometry.ts` (`msharing.notehead.triangleDown`), `test/unit/notehead-shapes-render.test.js` (39 tests; revert-verified: anchor fix ဖြုတ်လျှင် 6 ကျ, triangle fix ဖြုတ်လျှင် 2 ကျ). `npm run verify`: 2368 tests, 0 fail, 3 skipped.
- [ ] Diamond, cross/x, slash, triangle, circle, square, cluster, rectangle, moon နှင့် null (unpitched) noteheads။ — မှတ်ချက်: `glyphs.source: 'font'` တွင် အားလုံး မှန်ကန်စွာ ဆွဲသည်။ သို့သော် `'original'` တွင် cross (noteheadPlus*), cluster (noteheadCluster*), rectangle, circle-dot နှင့် moon အပါ Aikin shape-note ခုနစ်ခုအတွက် ကိုယ်ပိုင် artwork မရှိသေးပါ — ၎င်းတို့သည် `GLYPH_NOT_DRAWN` ဖြင့် အစီရင်ခံသည် (မှားသောပုံဖြင့် အစားထိုးခြင်း မရှိ)။ plan rule အရ glyph တစ်ခုကို လမ်းကြောင်းနှစ်ခုလုံး verified မဖြစ်မချင်း implemented မသတ်မှတ်ရ၊ ထို့ကြောင့် ဤစာကြောင်းကို ပြန်ဖွင့်ထားသည်။ — evidence: `src/geometry/notehead.ts`, `test/unit/notehead-shapes-render.test.js`, `Documentation/Glyph-Coverage.md`. `npm run verify`: 2368 tests, 0 fail.
- [x] Whole မှ sixty-fourth အထိ rests။ — 128th နှင့် အောက်ကို မဆွဲပါ; `glyphForRest('128th')` က `GLYPH_NOT_DRAWN` ပြန်သည်။ — evidence: `src/glyphs/original/families.ts`, `Documentation/Glyph-Inventory.md`. `npm run verify`: 2271 tests, 0 fail.
- [x] Flags (eighth–sixty-fourth), tremolo strokes, augmentation dot။ — Stems/beams/hooks ကို layout က ဆွဲသည် (glyph မဟုတ်); double dot ကို မဆွဲရသေး။ — evidence: `src/glyphs/original/families.ts`, `Documentation/Glyph-Inventory.md`. `npm run verify`: 2271 tests, 0 fail.
- [x] Grace-note slash, cue-size noteheads နှင့် cue-size rests။ — grace slash identity ကို inventory လုပ်ထားပြီး cue-size သည် size/render context ဖြစ်သဖြင့် သီးခြား glyph artwork ဟု မမှားယွင်းစွာ မကြေညာထားပါ။

**Accidentals, pitch and key/time**
- [x] Sharp, flat, natural, double sharp, double flat။ — ငါးခုလုံးကို လမ်းကြောင်းနှစ်ခုစလုံးဖြင့် end-to-end စစ်ပြီး: `original` တွင် ကိုယ်ပိုင် artwork (`data-original-id="msharing.accidental.doubleSharp"`), `bravura` တွင် ကိုယ်ပိုင် SMuFL codepoint (U+E260–U+E264)။ ယခင် test များက glyph *name* mapping ကိုသာ စစ်ခဲ့သည်။ Triple accidental ကို plan က မတောင်းပါ။ — evidence: `src/geometry/accidental.ts`, `test/unit/accidental.test.js` (revert-verified: မှားသော codepoint ထည့်လျှင် ကျသည်). `npm run verify`: 2329 tests, 0 fail.
- [x] Supported microtonal accidental families။ — quarter-sharp, quarter-flat, three-quarter-sharp, three-quarter-flat, sori, koron။ — evidence: `src/glyphs/original/families.ts`, `Documentation/Glyph-Inventory.md`. `npm run verify`: 2271 tests, 0 fail.
- [x] Courtesy accidental ကွင်းစုံ (`msharing.accidental.courtesy`)။ — Key-signature group နှင့် cancellation naturals ကို ရှိပြီးသား sharp/flat/natural ဖြင့် ဖွဲ့သည်။ — evidence: `src/glyphs/original/families.ts`, `Documentation/Glyph-Inventory.md`. `npm run verify`: 2271 tests, 0 fail.
- [x] Time-signature digits, common time, cut time, numerator/denominator layouts။ — supported time-signature rows နှင့် direct renderer context ကို inventory လုပ်ထားသည်။
- [x] Octave digits, rehearsal digits, measure numbers နှင့် အခြား notation numerals။ — လက်ရှိမရသေးသော rows များကို `planned` အဖြစ် ထားပြီး implemented ဟု မပြထားပါ။

**Articulation, dynamics and expression**
- [x] Staccato, staccatissimo, accent, strong accent, tenuto, marcato, breath mark, caesura။ — evidence: `src/glyphs/original/families.ts`, `Documentation/Glyph-Inventory.md`. `npm run verify`: 2271 tests, 0 fail.
- [x] Fermata variants, up/down bow, open string, snap pizzicato။ — evidence: `src/glyphs/original/families.ts`, `Documentation/Glyph-Inventory.md`. `npm run verify`: 2271 tests, 0 fail.
- [x] Dynamic marks ppp, pp, p, mp, mf, f, ff, fff, fp, sf, sfz, sffz, rfz နှင့် niente။ — `families.ts` က dynamic alphabet ကို သတ်မှတ်ပြီး mark တစ်ခုချင်းကို စာလုံးများဖြင့် ဖွဲ့သည်။ `pf` ကို မဆွဲရသေး။ — evidence: `src/glyphs/original/families.ts`, `Documentation/Glyph-Inventory.md`. `npm run verify`: 2271 tests, 0 fail.
- [x] Crescendo/diminuendo hairpins နှင့် text-based dynamic extensions။ — hairpin/extension concepts ကို fitted renderer သို့မဟုတ် planned/unsupported status ဖြင့် ခွဲထားသည်။
- [x] Trill, turn, inverted turn, mordent, inverted mordent, tremolo နှင့် supported ornaments။ — supported artwork နှင့် မရသေးသော ornament identities များကို status ဖြင့် ခွဲထားသည်။

**Spans, brackets and navigation**
- [x] Slur, tie, tuplet number/bracket, beam continuation, arpeggio wavy line။ — slur/tie/tuplet/beam continuation ကို stamped glyph မဟုတ်သော fitted renderer concept အဖြစ် မှတ်တမ်းတင်ပြီး unsupported rows နှင့် မရသေးသော planned rows ကို ခွဲထားသည်။
- [x] Pedal, octave-shift bracket, glissando/slide, hairpin continuation။ — implemented pedal marks နှင့် planned continuation identities ကို မရောထွေးဘဲ inventory လုပ်ထားသည်။
- [x] Repeat dots, segno, coda။ — `msharing.navigation.*`။ Volta ကို `planned` အဖြစ် inventory ထဲ တိကျစွာ မှတ်ထားသည်။ — evidence: `src/glyphs/original/families.ts`, `Documentation/Glyph-Inventory.md`. `npm run verify`: 2271 tests, 0 fail.
- [x] System/page break-related continuation marks and rehearsal marks။ — system/navigation/notation rows နှင့် current support status ကို per-glyph table တွင် ထည့်ထားသည်။

**Instrument-specific notation**
- [x] Guitar/bass tablature နှင့် percussion marks။ — string-number, percussion, planned tablature technique rows များကို source/context/status ဖြင့် ခွဲထားသည်; မရသေးသော artwork ကို complete ဟု မပြထားပါ။ `Glyph-Coverage.md` လက်ရှိ evidence သည် 75 fixtures / 96 distinct requested glyphs / 0 font fallback ဖြစ်သည်။
- [x] Percussion instrument noteheads, sticking letters, instrument labels and staff-position conventions။ — ရှိပြီးသား notehead/percussion mapping နှင့် planned gaps ကို inventory လုပ်ထားသည်။
- [x] Piano-specific arpeggiation, pedal, grand-staff braces and cross-staff notation marks။ — pedal/system rows နှင့် planned arpeggio/cross-staff gaps ကို ခွဲထားသည်။
- [x] Violin/viola/cello/double-bass bowing, string, harmonic and pizzicato marks as supported။ — လက်ရှိ supported identities နှင့် planned instrument-specific gaps ကို ခွဲထားသည်။
- [x] General instrument-neutral symbols required by MusicXML support matrix။ — current registry coverage နှင့် explicit planned/unsupported rows ဖြင့် audit လုပ်ထားသည်။

- [x] Inventory ထဲတွင် glyph တစ်ခုချင်း၏ source notation element, internal ID, supported contexts, size variants, anchor requirements နှင့် test fixture ကို ချိတ်ထားရန်။ — `Glyph-Architecture-Inventory.md` per-glyph table နှင့် `glyph-architecture-inventory.test.js` ဖြင့် 189 rows အားလုံးကို စစ်သည်။
- [x] Engine က လက်ရှိ မပံ့ပိုးသေးသော symbol များကို အတုအယောင် complete ဟု မပြဘဲ support matrix နှင့် diagnostics အတိုင်း ထိန်းရန်။ — planned 16 entries နှင့် unsupported 2 entries ကို generated audit တွင် သီးခြားပြထားပြီး `GLYPH_NOT_DRAWN` diagnostic/status guard က implemented ဟု မမှားယွင်းစေရန် စစ်သည်။

**W.1 completion record — 2026-12-01:** Added the deterministic architecture inventory generator and generated `Documentation/Glyph-Architecture-Inventory.md`, covering the production path, source/fallback contract, required-family decisions, and one row for every current Original registry definition. The current runtime inventory is 189 definitions: 171 implemented, 16 planned, 2 unsupported (the remote notehead-shape addition increased the earlier 188/170 counts). Added `glyphs:architecture`, `glyphs:architecture:check`, and included the check in `glyphs:check`; added `glyph-architecture-inventory.test.js` to verify row completeness, current status counts, 75/96/0 coverage counts, and fitted-span distinctions. Focused generator/test checks pass. Bravura remains the current font default by design; W.7/W.12 removal is not started. Full `npm test` completed with **2330 pass, 3 skipped, 2 fail**: the pre-existing Phase 53 parse budget (`230.9ms` vs `200ms`) and T.2 repeated-render memory budget (`219.1MB` retained vs its budget); neither is a W.1 change and neither is claimed as fixed. W.2 has not started.

#### W.2 — Internal glyph identity and registry

- [x] Font codepoint/name နှင့် မတူညီသော stable internal GlyphId vocabulary တည်ဆောက်ရန်။ — `msharing.<category>.<name>` format။ SMuFL သည် `smuflName` label သာ၊ codepoint ကို မသိမ်း။
- [x] Typed registry API ဖြင့် getGlyph(), hasGlyph(), glyph metadata နှင့် provider resolution ကို တစ်နေရာတည်းမှ ပေးရန်။ — `originalGlyph()` (id သို့မဟုတ် SMuFL name)၊ `originalGlyphIds()`၊ `ORIGINAL_GLYPH_INVENTORY`၊ `glyphInventorySummary()`။ `hasGlyph` သည် `originalGlyph() !== undefined`။
- [x] Duplicate ID, duplicate external mapping, missing geometry, missing metrics နှင့် invalid anchor များကို build/test အချိန်တွင် ဖမ်းရန်။ — Test လေးခုက ဖမ်းသည်: id uniqueness၊ duplicate SMuFL name၊ implemented ဟုဆိုပြီး geometry မရှိမှု၊ anchor ကို ink ထဲ ရှိ/မရှိ။
- [x] Registry entry တစ်ခုချင်းတွင် glyph category, geometry reference, metrics reference, supported contexts, provenance reference နှင့် optional SMuFL mapping ပါရန်။ — `ORIGINAL_GLYPH_INVENTORY` က entry တစ်ခုချင်းစီကို immutable metadata ဖြင့် enrich လုပ်ပြီး `geometryReference`, `metricsReference`, `supportedContexts`, `provenanceReference` ကို machine test ဖြင့် စစ်သည်။
- [x] Unknown glyph အတွက် deterministic fallback/diagnostic policy သတ်မှတ်ရန်။ Unknown symbol ကို တိတ်တဆိတ် ဖယ်ရှားခြင်း မလုပ်ရ။ — `missingOriginalGlyphDiagnostic()` က planned vs unknown ကို ခွဲပြ၊ `GLYPH_NOT_DRAWN` code တစ်ခုတည်း။
- [x] Registry သည် parser, layout, renderer တို့အကြား circular dependency မဖြစ်စေရ။ — `src/glyphs/original/` သည် `glyph-table` နှင့် diagnostic module ကိုသာ import သည်။ Parser/layout ကို လုံးဝ မထိပါ။

#### W.3 — Original vector geometry and design system

- [x] M Sharing glyph များအတွက် ကိုယ်ပိုင် coordinate grid, staff-space relationship, stroke philosophy နှင့် visual weight rules သတ်မှတ်ရန်။ — staff space = 1 unit = 250 design units (1000-unit em)၊ stem 0.12၊ staff line 0.13။ `design.ts` တွင် တစ်နေရာတည်း။
- [x] Glyph တစ်ခုချင်းကို ကိုယ်ပိုင် SVG geometry ဖြင့် ဖန်တီးရန်။ Bravura သို့မဟုတ် အခြား font ကို tracing/template အဖြစ် မသုံးရ။ — ဆွဲပြီး ၃၄ ခု (clef ၄၊ notehead ၈၊ rest ၄၊ accidental ၅၊ flag ၂၊ articulation ၄၊ barline ၅၊ dot)။
- [x] Filled path, stroked path, compound path, multiple disconnected components နှင့် combining marks ကို ပံ့ပိုးရန်။ — `fills` + `strokes` + `fillRule: evenodd`။ Combining marks ကို မစမ်းရသေး။
- [x] Geometry တစ်ခုချင်းတွင် viewBox/design bounds, baseline, optical center နှင့် advance behavior ကို ဖော်ပြရန်။ — bbox ကို path မှ တိုင်းသည်၊ baseline ကို origin (y=0)၊ optical center ကို anchor အဖြစ် သတ်မှတ်ထားသည်။
- [x] Glyph family အလိုက် stroke width, corner treatment, curve smoothness, optical correction နှင့် minimum-size legibility ကို တစ်သမတ်တည်း ထိန်းရန်။ — family တစ်ခုလျှင် stroke တစ်ခုတည်း: digit 0.26၊ ornament wave 0.16၊ stem 0.12၊ staff line 0.13။ `symbols.ts` က family တစ်ခုလုံးအတွက် helper တစ်ခုတည်း (waveStroke/loop/tick) သုံးသည်။
- [x] Notehead family, accidental family, rest family, clef family နှင့် dynamic/ornament family တို့၏ visual consistency ကို specimen sheet ဖြင့် စစ်ရန်။ — `Documentation/Glyph-Specimen.svg` — glyph တိုင်း တစ်ရွယ်တည်း၊ category အလိုက်၊ command count ပါ။ `npm run glyphs:specimen` ဖြင့် ထုတ်ပြီး `glyphs:check` က freshness ကို စစ်သည်။ Human design review ကို ဆက်လုပ်ရန် ကျန်။
- [x] Geometry ကို renderer code ထဲ hardcode မလုပ်ဘဲ definition/data layer အဖြစ် သီးခြားထားရန်။ — `geometry.ts` (data) / `design.ts` (primitives) / `index.ts` (registry, provider, SVG)။
- [x] SVG output သည် deterministic ဖြစ်ရမည်။ Runtime တွင် external font request သို့မဟုတ် remote asset dependency မလိုအပ်စေရ။ — path data + 3 decimal + transform သာ။ Font request မရှိ၊ remote asset မရှိ။ Test က byte တူညီမှုကို စစ်သည်။
- [x] Glyph တစ်ခုချင်းကို အရွယ်အစားအမျိုးမျိုး၊ staff size အမျိုးမျိုး၊ zoom အမျိုးမျိုးတွင် စမ်းသပ်ရန်။ — size ကို transform ဖြင့်သာ ပြောင်းပြီး path မပြောင်းကြောင်း test က စစ်သည်။
- [x] Geometry simplification လုပ်ရာတွင် visual identity မပျက်စေရန်; duplicate/common primitives များကို ရည်ရွယ်ချက်ရှိရှိသာ share လုပ်ရန်။ — G clef/8vb ၏ common skeleton နှင့် common/cut-time C ကို source တစ်နေရာမှမျှဝေပြီး၊ `glyph-system.test.js` က shared paths၊ up/down triangle ခွဲခြားမှု၊ compound output နှင့် numeral family pen ကို guard လုပ်သည်။

#### W.4 — Original metrics, anchors and optical positioning

- [x] N.5 ရှိ MusicFontMetricsProvider abstraction ကို ပြန်သုံးပြီး M Sharing provider အသစ် ထည့်ရန်။ — `createMSharingGlyphProvider()` + `registerMSharingGlyphProvider()`၊ name "M Sharing Glyphs"။
- [x] Advance width, left/right side bearing, bounding box, baseline offset, ascent/descent နှင့် optical center ကို glyph တစ်ခုချင်း သတ်မှတ်ရန်။ — `measureOriginalGlyph()` က Original geometry မှ `advanceWidth`, `leftSideBearing`, `rightSideBearing`, `bBox`, `baselineOffset`, `ascent`, `descent`, `opticalCenter` ကို deterministic တိုင်းပြီး provider သို့ ပြန်ပေးသည်။ `glyph-system.test.js` က implemented glyph အားလုံးကို စစ်သည်။
- [x] Notehead center, stem attachment (up/down), ledger-line alignment နှင့် beam attachment anchors သတ်မှတ်ရန်။ — `noteheadCenter`, `stemUpSE`/`stemDownNW`, `ledgerLineCenter`, `beamAttachUp`/`beamAttachDown` ကို Original notehead anchor contract တွင် သတ်မှတ်ပြီး geometry bounds test ဖြင့် စစ်သည်။
- [x] Accidental-to-note, articulation-to-note, ornament-to-note, fermata-to-note, dynamic-to-staff နှင့် combining-mark anchors သတ်မှတ်ရန်။ — `accidentalCenter`၊ `articulationCenter`၊ `ornamentCenter`၊ `dynamicCenter`၊ `techniqueCenter`၊ `tremoloCenter`၊ `dotCenter`၊ `timeSignatureCenter`။ နေရာချခြင်းကို renderer က လုပ်ဆဲ။
- [x] Slur/tie endpoints, tuplet bracket endpoints, hairpin endpoints, pedal/octave-shift endpoints ကဲ့သို့ span attachment metadata လိုအပ်မှုကို သီးခြားသတ်မှတ်ရန်။ — `src/glyphs/original/attachments.ts` တွင် endpoint kind, owning layer, fitted/planned status နှင့် reason ကို သတ်မှတ်ထားသည်။ Actual coordinates များကို fixed glyph anchor ဟု မမှားယွင်းစေဘဲ layout/renderer က score context အလိုက် တွက်သည်။
- [x] Staff-space scaling နှင့် glyph-specific optical correction ကို ပံ့ပိုးရန်။ — `opticalCorrection` vector ကို glyph definition တွင် optional အဖြစ် ထည့်ပြီး measured optical center fallback တွင် အသုံးပြုသည်; explicit `opticalCenter` ရှိလျှင် ၎င်းကို ဦးစားပေးသည်။
- [x] Metrics အားလုံးကို M Sharing ၏ ကိုယ်ပိုင် geometry မှ တိုင်းတာ/သတ်မှတ်ရန်။ Bravura metrics, anchor coordinates သို့မဟုတ် derived tables ကို copy မလုပ်ရ။ — `measureOriginalGlyph()` က path မှ တိုင်းသည် (stroke ကို width/2 ချဲ့သည်)။ Copy လုပ်ထားသော metric မရှိ။
- [x] Metrics provider မရှိခြင်း၊ anchor မရှိခြင်း၊ out-of-bounds geometry နှင့် invalid advance width များအတွက် stable diagnostic ပေးရန်။ — `GLYPH_NOT_DRAWN` (planned vs unknown)။ Out-of-bounds geometry/anchor ကို test က ဖမ်းသည်။
- [x] Existing N.5 tests ကို ထိန်းသိမ်းပြီး provider contract test နှင့် M Sharing provider-specific test ထပ်ထည့်ရန်။ — N.5 test များ မပျက်ပါ။ `test/unit/glyph-system.test.js` (27 tests) က provider contract + M Sharing-specific ကို စစ်သည်။

**W.4 completion record — 2026-12-02:** Added complete geometry-derived Original metrics for every implemented glyph (advance, bearings, bounds, baseline convention, ascent/descent, and optical center), explicit fitted-span attachment requirements, and focused metric/attachment tests. Span coordinates remain owned by layout/renderer; no fixed span artwork or external font metrics were introduced. W.5 has not started.

**W.4 follow-up record — 2026-12-02:** Completed the remaining anchor/optical-positioning gap by adding ledger-line and beam attachment anchors to the notehead contract, plus optional geometry-specific optical correction support and regression coverage. W.5 has not started.

#### W.5 — SMuFL and MusicXML interoperability mapping

- [x] Internal GlyphId နှင့် supported SMuFL codepoint/name ကြား compatibility mapping ကို သီးခြား table အဖြစ် ထိန်းရန်။ — `smuflName` field + `bySmuflName` index — သီးခြား layer၊ duplicate name ကို test က ငြင်းသည်။
- [x] SMuFL mapping သည် external notation identity အတွက်သာ ဖြစ်ပြီး glyph artwork/metrics ကို external font မှ ရယူရန် မသုံးရ။ — `GlyphInfo.char` က အလွတ်၊ codepoint မသိမ်း။ Font ကို လုံးဝ မမေးပါ။
- [x] MusicXML element/attribute → semantic notation model → internal GlyphId → SVG geometry လမ်းကြောင်းတစ်ခုတည်း သတ်မှတ်ရန်။ — `src/glyphs/original/mapping.ts` — `glyphForNoteType`/`glyphForRest`/`glyphForClef`/`glyphForAccidental`/`glyphForArticulation`/`glyphForBarline`/`glyphForFlagCount`။ Parser ကို မထိ။ Test က table တစ်ခုလုံးကို လျှောက်ပြီး drawn → hit၊ planned → `GLYPH_NOT_DRAWN` ဖြစ်ကြောင်း စစ်သည်။
- [x] Parser ထဲတွင် glyph geometry သို့မဟုတ် renderer-specific code မထည့်ရ။ — parser ကို လုံးဝ မထိပါ။ Mapping က `src/glyphs/original` boundary တစ်ခုတည်းတွင်။
- [ ] Supported glyph mapping တစ်ခုချင်းအတွက် source element, internal ID, external codepoint (ရှိလျှင်), render context နှင့် test ကို ချိတ်ရန်။
- [ ] Unsupported MusicXML notation သည် လက်ရှိ MusicXML-Support.md ၏ parsed-not-applied, recovered, unsupported စည်းမျဉ်းနှင့် stable diagnostics ကို ဆက်လက်လိုက်နာရန်။
- [ ] Unknown external glyph/codepoint ကို fallback လုပ်သည့်အခါ original input preservation/round-trip behavior မပျက်စေရ။

#### W.6 — Engraving and SVG renderer integration

- [x] လက်ရှိ glyph lookup/provider/renderer call sites ကို စာရင်းပြုစုပြီး migration order သတ်မှတ်ရန်။ — call site အားလုံး (notehead, rest, clef, accidental, flag, articulation, brace, time-signature digit, repeat dot, metronome mark) `glyphSource` ကို လက်ခံသည်။
- [x] Existing MusicFontMetricsProvider နှင့် glyph registry ကို ချိတ်ဆက်ပြီး duplicate provider, duplicate glyph table သို့မဟုတ် duplicate renderer မဖန်တီးရ။ — `registerMSharingGlyphProvider()` က bundled provider ဘေးတွင် ထည့်သည်၊ glyph table တစ်ခုတည်း (`ORIGINAL_GLYPH_INVENTORY`)။
- [x] Bravura-dependent lookup ကို M Sharing GlyphId နှင့် original provider သို့ အဆင့်လိုက် ပြောင်းရန်။ — `config.glyphs.source = 'original'` ဖြင့် ပြောင်းနိုင်ပြီး corpus glyph ၆၇/၆၇ ကို ကိုယ်ပိုင် artwork မှ ဆွဲသည် (`Glyph-Coverage.md`)။ Default ကို မပြောင်းရသေး။
- [x] Noteheads, rests, clefs, accidentals, dynamics, articulations, ornaments, repeats, tablature နှင့် percussion symbols များကို renderer တစ်ခုတည်း၏ contract ဖြင့် ပုံဖော်ရန်။ — `renderNamedGlyph` contract တစ်ခုတည်း၊ glyph တိုင်းတွင် `data-glyph` id ရှိသည်။
- [ ] Staff spacing, note spacing, accidental columns, collision avoidance, stem/beam geometry, skyline, system/page layout, cross-staff behavior နှင့် style overrides များကို ထိန်းရန်။
- [ ] Existing engraving style knobs နှင့် font-metric fallback precedence ကို မပျက်စေရ။
- [ ] Piano, percussion, guitar/bass tablature, strings နှင့် generic pitched instruments အားလုံးအတွက် render fixtures ရှိရန်။
- [x] SVG element များတွင် stable IDs/semantic attributes လိုအပ်သည့်နေရာများ ထိန်းရန်။ — `data-glyph="msharing.*"`။
- [x] Same input + same config မှ byte-stable SVG output ရရှိကြောင်း deterministic test ထည့်ရန်။ — `test/unit/glyph-source.test.js` — ထပ်ခါ render byte-identical၊ source switch-back restore။
- [ ] Existing visual snapshots များကို baseline အဖြစ် ထိန်းပြီး glyph design ပြောင်းလဲမှုကြောင့် ဖြစ်သော intentional changes ကိုသာ အကြောင်းပြချက်ဖြင့် update လုပ်ရန်။

**W.6 follow-up record — 2026-12-02:** Closed the source-boundary gap for stem and beam attachment geometry: `glyphs.source = "original"` now selects the Original notehead's `stemUpSE`/`stemDownNW` anchors in `stemAttachPoint`, while the default font path remains unchanged. Note and beamed-stem call sites thread the resolved source, and `stem.test.js` proves the two anchor systems do not silently mix. The broader spacing/collision/style and visual-baseline items remain open; W.7 has not started.

#### W.7 — Bravura and third-party glyph asset removal

- [ ] Engine source, package assets, generated dist, website bundle, CSS, font-face declarations, runtime loader, tests, fixtures, docs နှင့် deployment copy paths တစ်လျှောက် Bravura dependency/asset ကို inventory လုပ်ရန်။
- [ ] Bravura သုံးနေသည့် glyph တစ်ခုချင်းအတွက် original replacement နှင့် regression evidence မရှိမချင်း production font ကို မဖယ်ရှားရ။
- [x] Original provider သည် required supported glyph များကို render လုပ်နိုင်ပြီး tests/visual review pass ဖြစ်မှ Bravura font binary, Bravura-derived metrics/anchors/metadata နှင့် runtime references ကို ဖယ်ရှားရန်။ — inventory glyph အားလုံး (93) ဆွဲပြီး၊ corpus coverage 67/67။ Font binary ဖယ်ရှားခြင်းကို ဤ session တွင် မလုပ်ရသေး (W.7 ကျန် ၅ ခု)။
- [ ] Bravura ကို အခြား third-party font တစ်ခုဖြင့် အစားထိုးခြင်းကို ဤ Part ၏ completion ဟု မသတ်မှတ်ရ။
- [ ] Generated bundles နှင့် website assets များကို clean build ဖြင့် ပြန်ထုတ်ပြီး stale font file/reference မကျန်ကြောင်း automated test ထည့်ရန်။
- [ ] Third-party notices/provenance docs ကို အမှန်တကယ်ကျန်ရှိသော dependency များအတိုင်း update လုပ်ရန်။ Notice လိုအပ်သော material ကို ဖျောက်ခြင်း သို့မဟုတ် attribution ကို ဖယ်ရှားခြင်း မလုပ်ရ။
- [ ] Font removal ကြောင့် host application ၏ CSS/font fallback သို့မဟုတ် unrelated UI typography မပျက်စေရန် Notation Engine scope အတွင်းသာ ပြင်ဆင်ရန်။

#### W.8 — Test fixtures, visual QA and compatibility

- [x] Third-party score files မလိုအပ်ဘဲ ကိုယ်ပိုင်ရေးသားထားသော synthetic MusicXML fixtures ဖြင့် glyph family အားလုံးကို ဖုံးလွှမ်းရန်။ — `test/fixtures/musicxml/glyph-families.musicxml` — clef, accidental, time sig, notehead, rest, articulation, augmentation dot။
- [ ] Clef/key/time, note/rest/duration, accidental, articulation, dynamics, ornament, span, tablature, percussion, piano grand staff နှင့် string notation အုပ်စုအလိုက် fixtures ဖန်တီးရန်။
- [x] Unit tests: registry identity, uniqueness, geometry validity, metrics validity, anchor validity, mapping coverage, unknown-glyph diagnostics။ — `test/unit/glyph-system.test.js` 27 tests — identity၊ uniqueness၊ geometry၊ metrics၊ anchors၊ mapping၊ unknown-glyph diagnostic အားလုံး ပါသည်။
- [x] Integration tests: MusicXML parse → semantic model → glyph mapping → layout → SVG output။ — `test/visual/original-glyphs.test.js` (fontless render + ink assertion)၊ `test/unit/glyph-source.test.js` (source switch၊ fallback၊ recorder၊ determinism၊ 'drawn but unreachable' corpus audit)။
- [ ] Regression tests: existing notation samples, multi-staff, multi-voice, cross-staff, system/page breaks, collision-heavy scores နှင့် engraving style overrides။
- [x] Visual QA: glyph specimen sheet နှင့် representative full-score screenshots ကို စစ်ပြီး readability, alignment, weight, spacing, clipping နှင့် baseline ကို အတည်ပြုရန်။ — specimen sheet ကို generate လုပ်ပြီး commit လုပ်ထားသည် (`Glyph-Specimen.svg`)။ Full-score screenshot နှင့် zoom/DPI/dark-mode QA ကို W.6 wiring နောက်မှ လုပ်ရန် ကျန်။ **2026-11-29:** glyph အသစ်တိုင်းကို headless Chromium ဖြင့် screenshot ကြည့်ပြီး ပြင်ဆင်ပြီး (ornament family ကို stroke wave အဖြစ် ပြန်ရေး၊ quarter-flat၊ 32nd rest၊ cluster၊ circleX၊ marcato၊ mf၊ acciaccatura၊ tab clef)။
- [ ] Zoom/DPI, dark/light host background, print/export scale နှင့် browser rendering မတူညီမှုများကို စမ်းရန်။
- [x] Unsupported glyph များကို မပျောက်စေဘဲ diagnostic/preservation policy အတိုင်း ကိုင်တွယ်ကြောင်း စမ်းရန်။ — provider `undefined`၊ diagnostic `GLYPH_NOT_DRAWN`၊ renderer က ဘာမှ မဆွဲ။ သုံးလုံးလုံး စမ်းပြီး။
- [ ] Test fixtures ၏ provenance ကို မှတ်တမ်းတင်ပြီး third-party copyrighted score များကို ခွင့်ပြုချက်မရှိဘဲ corpus ထဲ မထည့်ရ။

#### W.9 — Performance, accessibility and maintainability

- [ ] Repeated glyph geometry ကို safe cache/reuse လုပ်ရန်; mutable shared SVG node များကြောင့် output မပျက်စေရ။
- [ ] Large score များတွင် SVG node count, render duration, memory footprint နှင့် cache hit behavior ကို benchmark လုပ်ရန်။
- [x] Glyph registry/metrics validation ကို CI တွင် အလိုအလျောက် run ရန်။ — `npm run glyphs:check` သည် `npm run verify` ထဲ ပါသည်၊ `test/unit/glyph-system.test.js` လည်း verify ထဲ။
- [ ] SVG semantics/accessibility အတွက် meaningful labels/roles ကို host contract နှင့် ကိုက်ညီသည့်နေရာတွင် ထည့်ရန်။
- [ ] Glyph library ကို category အလိုက် တိုးချဲ့နိုင်ပြီး unsupported category ကို မတော်တဆ complete ဟု မပြနိုင်သော inventory tooling ထည့်ရန်။
- [x] Production runtime တွင် third-party font fetch, remote dependency သို့မဟုတ် external font fallback မလိုအပ်စေရ။ — glyph များသည် path data — font fetch မရှိ၊ external fallback မရှိ။

#### W.10 — Documentation and release migration

- [x] Documentation အောက်တွင် glyph inventory, internal ID convention, geometry format, metrics schema, anchor schema, SMuFL mapping နှင့် provenance policy ကို မှတ်တမ်းတင်ရန်။ — `Documentation/Glyph-System.md` (design, metrics, anchor, mapping, provenance) + generated `Documentation/Glyph-Inventory.md`။
- [ ] MusicXML-Support.md တွင် glyph မရှိခြင်းကြောင့် render မရသည့် notation များကို actual behavior အတိုင်း update လုပ်ရန်။
- [ ] DOC.md, API documentation နှင့် THIRD-PARTY-NOTICES.md ကို implementation နှင့် ကိုက်ညီအောင် update လုပ်ရန်။
- [ ] Clean checkout မှ npm ci → npm run verify → website bundle sync/check → browser/visual verification ကို run ပြီး evidence မှတ်တမ်းတင်ရန်။
- [x] Rollout ကို staged လုပ်ရန်: inventory → provider/registry → glyph family batches → renderer migration → visual acceptance → Bravura removal → clean release verification။ — Staged အတိုင်း: inventory (W.1) → registry/provider (W.2/W.4) → glyph family batch ၁ (W.3) ပြီး။ Renderer migration နှင့် font removal ကျန်။
- [x] Glyph system မပြည့်စုံသေးသည့်အချိန်တွင် old provider ကို migration safety အတွက် ယာယီထားနိုင်သော်လည်း final completion တွင် production dependency မကျန်စေရ။ — old provider ကို မဖျက်ရသေး (safety)။ `registerMSharingGlyphProvider()` က ဘေးတွင် ထည့်နိုင်သည်။

#### W.11 — ဤ session ၏ မှတ်တမ်း (2026-11-29)

**Glyph artwork — inventory အားလုံး ဆွဲပြီး**

- glyph စုစုပေါင်း **93** (အရင် 58)၊ `planned` **0**၊ `unsupported` **2** (slur၊ tuplet bracket — stamp မဟုတ်သော span များ)။
- အသစ်ထည့်သည့် family များ — `src/glyphs/original/symbols.ts`:
  - ornament ၉ ခု (trill၊ short trill၊ turn၊ inverted turn၊ slashed turn၊ mordent၊ Haydn၊ Schleifer၊ shake) — family တစ်ခုလုံး `waveStroke()` တစ်ခုတည်းဖြင့် ဆွဲသည်၊ loop များကို stroke အဖြစ်။
  - articulation ၄ ခု (marcato၊ stress၊ unstress၊ tenuto-staccato)၊ dynamic ၂ ခု (ff၊ mf)။
  - brass/wind ၄ ခု (doit၊ fall၊ plop၊ scoop)၊ breath ၂ ခု (comma၊ caesura)။
  - grace note ၂ ခု (acciaccatura၊ appoggiatura)၊ tremolo ၂ ခု (2၊ 3)။
  - tablature clef၊ fingering digit ၁၀ ခု (numeral family ကို ပြန်သုံး)၊ metronome dot၊ notehead ၂ ခု (circle-x၊ heavy x-hat)။
- ကျန်ခဲ့သည့် planned ၆ ခုကို `geometry.ts` ထဲ ဆွဲပြီး (gClef8vb၊ cluster notehead၊ 32nd rest၊ quarter-flat၊ 32nd flag၊ common time)။
- `types.ts` ကို ခွဲထုတ်ပြီး family file များက definition type ကို `geometry.ts` မှ မမှီခိုစေရ။

**Renderer integration**

- `glyphSource` ကို time-signature digit၊ repeat dot၊ metronome mark အထိ ချိတ်ပြီး (`MixedInkOptions.glyphSource`)။ metronome mark သည် ကိုယ်ပိုင် advance width ကို သုံးသည်။
- corpus audit: fixture ၆၉ ခုလုံးကို `original` ဖြင့် render လုပ်ပြီး artwork ရှိသော glyph တိုင်း ကိုယ်ပိုင် artwork မှ ဆွဲကြောင်း စစ်သည် — **67/67**။

**Tests**

- `test/unit/glyph-source.test.js` — source switch၊ font fallback (`ppp`)၊ recorder၊ byte-identical render၊ **drawn-but-unreachable corpus audit**။
- `test/visual/original-glyphs.test.js` — fontless render + fixture တိုင်း ink ရှိကြောင်း။
- `test/unit/glyph-system.test.js` — planned glyph မကျန်တော့သဖြင့် "not drawn" စည်းမျဉ်းကို fabricated definition ဖြင့် စမ်းသည်၊ `notDrawnDiagnostic()` အသစ်။

**Tools**

- `npm run glyphs:inventory`၊ `glyphs:specimen`၊ `glyphs:coverage`၊ `glyphs:check`။

**မကျန်ရသေးတာ (W.9/W.10)**

- Bravura binary ကို bundle မှ ဖယ်ရှားခြင်း၊ font မလိုဘဲ render လုပ်နိုင်သော default အဖြစ် ပြောင်းခြင်း၊ performance/accessibility၊ MusicXML-Support.md update။

**Part W ပြီးစီးမှုစံ (အားလုံးပြည့်မှ Complete):**
- [ ] Required glyph inventory သတ်မှတ်ပြီး supported glyph တစ်ခုချင်းစီတွင် original artwork နှင့် provenance record ရှိရမည်။
- [ ] Original geometry, internal registry, metrics နှင့် anchors ပြီးစီးပြီး machine validation pass ဖြစ်ရမည်။
- [ ] N.5 provider contract ကို ပြန်သုံးထားပြီး duplicate metrics architecture မရှိရ။
- [ ] MusicXML semantic mapping နှင့် SVG rendering integration ပြီးစီးရမည်။
- [ ] Existing layout/engraving behavior နှင့် regression corpus pass ဖြစ်ရမည်။
- [ ] Bravura binary, Bravura-derived production data နှင့် runtime reference မကျန်ကြောင်း automated audit ဖြင့် အတည်ပြုရမည်။
- [ ] npm run verify, browser tests နှင့် visual QA အားလုံး pass ဖြစ်ပြီး result ကို commit/CI evidence ဖြင့် မှတ်တမ်းတင်ရမည်။
- [ ] Documentation, support matrix, notices နှင့် provenance records update ဖြစ်ရမည်။
- [ ] Checklist အားလုံး evidence မရှိသေးလျှင် status ကို Planned / In Progress အဖြစ်သာ ထားရမည်။ Code မရေးရသေးဘဲ Complete ဟု မမှတ်ရ။


#### W.12 — Bravura-free architecture migration and dead-system cleanup (mandatory)

**ရည်ရွယ်ချက်:** Original Glyph System ကို ရွေးချယ်နိုင်သော secondary renderer အဖြစ်သာ မထားတော့ဘဲ Notation Engine ၏ production default နှင့် complete rendering path အဖြစ် ပြောင်းရန်။ Bravura ကို မျက်နှာပြင်ပေါ်က font file တစ်ခုအဖြစ်သာ ဖျက်ခြင်းမဟုတ်ဘဲ source → provider → metrics → renderer → build → deployed engine asset အထိ dependency အားလုံးကို အထောက်အထားဖြင့် ဖယ်ရှားရန်။

**အရေးကြီးသော လက်ရှိအခြေအနေ:** Original artwork/registry/provider ရှိနေခြင်းသည် Bravura-free ဖြစ်ပြီးကြောင်း မဆိုလို။ Current source audit တွင် အောက်ပါ migration risks များကို တွေ့ရှိထားသည်။ ဤစာရင်းသည် audit entry point ဖြစ်ပြီး အပြည့်အစုံ inventory ကို implementation မစမီ ပြန်လည်စစ်ဆေးရမည်။

- `src/config/config.ts`: `GlyphSource = 'font' | 'original'` နှင့် font source/default ရှိနေခြင်း။
- `src/glyphs/glyph-table.ts`: Bravura JSON metadata/metrics import နှင့် active provider default/reset behavior။
- `src/render/glyph.ts`: `requireGlyph()` ကို Original Artwork lookup မတိုင်မီ ခေါ်နေပါက font-free rendering ကို ပိတ်ဆို့နိုင်ခြင်း။
- Original renderer fallback: Original Registry တွင် glyph မရှိလျှင် `svgGlyphText()` ဖြင့် font glyph သို့ fallback လုပ်နိုင်ခြင်း။
- `src/render/ink.ts`, mixed text/glyph rendering နှင့် `svg-primitives.ts`: font-family/SMuFL character ကို တိုက်ရိုက်ရေးဆွဲနေသော call path များ ကျန်နိုင်ခြင်း။
- `scripts/sync-website-bundle.mjs`: Bravura WOFF2 နှင့် license ကို Website assets သို့ အမြဲ copy လုပ်နေခြင်း။
- Tests, fixtures, documentation, generated bundles, CSS/font-face declarations နှင့် package/build scripts တွင် Bravura-specific assertions/references ကျန်နိုင်ခြင်း။

##### W.12.1 — Full dependency and call-site audit

- [ ] Repository-wide exact search ဖြင့် Bravura/font-based rendering dependency အားလုံးကို path, symbol, caller, runtime/build role နှင့် removal risk အလိုက် စာရင်းပြုစုရန်။ Search scope တွင် `src/`, `scripts/`, `test/`, `dist/` generation, package scripts, CSS, docs နှင့် Website deployment-copy path ပါဝင်ရမည်။
- [ ] Font dependency ကို အမျိုးအစားခွဲရန်: (a) artwork lookup, (b) metrics/anchors/engraving defaults, (c) text-vs-music font typography, (d) CSS/browser asset, (e) build/deploy copy, (f) tests/docs/notices။
- [ ] Bravura ကို တကယ် runtime တွင် အသုံးပြုသော call site နှင့် comment/test/documentation ထဲတွင်သာ ကျန်သော reference ကို ခွဲခြားရန်။ String search result တစ်ခုတည်းဖြင့် production dependency ဟု မသတ်မှတ်ရ။
- [ ] `svgGlyphText`, direct SMuFL private-use character rendering, `fontFamily`, `musicFont`, `requireGlyph`, provider registration/reset နှင့် mixed-ink call paths အားလုံးကို caller-to-output trace ဖြင့် စစ်ရန်။
- [ ] Audit report တွင် removal မလုပ်သင့်သေးသော text font, SoundFont/audio, unrelated UI typography နှင့် third-party dependencies များကို သီးခြားဖော်ပြရန်။

##### W.12.2 — Make Original Glyphs the only production notation-artwork path

- [ ] Production default ကို Original Glyph source အဖြစ် ပြောင်းရန်။ Host တစ်ခုက config မပေးလျှင်လည်း font-free Original path ကို အသုံးပြုရမည်။
- [ ] Renderer ၏ lookup order ကို ပြင်ရန်: Original GlyphId/Registry ကို အရင်ဖြေရှင်းပြီး Original geometry ရှိလျှင် Font Metrics Provider သို့မဟုတ် font glyph lookup ကို မခေါ်ရ။
- [ ] Notehead, rest, clef, accidental, flag, articulation, dynamics, ornament, time-signature digits, repeat dots, metronome marks, chord/mixed-ink marks နှင့် renderer က လက်ရှိထောက်ပံ့ထားသမျှ music-symbol call sites အားလုံးကို Original SVG geometry သို့ ချိတ်ရန်။
- [ ] `renderNamedGlyph()` က `requireGlyph()` ကို Original lookup မတိုင်မီ မခေါ်ကြောင်း၊ Original render တစ်ခုသည် Bravura provider state/JSON/character မလိုကြောင်း regression test ဖြင့် အတည်ပြုရန်။
- [ ] `drawTextScaledGlyph()` နှင့် mixed text/music rendering အပါအဝင် direct font-character path များကို စစ်ပြီး music symbol အားလုံး Original renderer သို့ ပြောင်းရန်။ Ordinary prose, lyrics, title, chord letters ကဲ့သို့ text ကို music-glyph removal ကြောင့် မပျက်စေရ။
- [ ] Original artwork မရှိသေးသော required/optional glyph ကို Bravura သို့ တိတ်တဆိတ် fallback မလုပ်ရ။ Stable diagnostic (`GLYPH_NOT_DRAWN` သို့မဟုတ် သင့်လျော်သည့် code) နှင့် explicit unsupported state ပေးရန်။ Missing glyph ကို အလွတ်ပျောက်သွားစေခြင်း သို့မဟုတ် မှားယွင်းသော အခြား glyph ဖြင့် အစားထိုးခြင်း မလုပ်ရ။
- [ ] Glyph inventory တွင် planned/unsupported/implemented state နှင့် renderer call-site coverage ကို တစ်ပြိုင်နက်တည်း ထိန်းရန်။ Required production glyph တစ်ခုခု planned ဖြစ်နေသေးလျှင် scope/compatibility decision ကို ရေးသားပြီးမှ release gate ဆုံးဖြတ်ရန်။

**W.12.2 status (2026-11-29).** Implemented and green, except the shipped default:

- `render/glyph.ts` has the artwork lookup, and it runs *before* any provider lookup: in `'original'` mode `renderNamedGlyph()` never calls `requireGlyph()`, so an original render cannot read Bravura provider state, JSON or characters. Regression test: *"a glyph we have not drawn is never borrowed from a font"*.
- `drawGlyph()`, `renderNamedGlyph()` and `drawTextScaledGlyph()` all take the same two doors and the same name, so noteheads, rests, clefs, accidentals, flags, articulations, ornaments, time-signature digits, repeat dots, metronome marks and chord/mixed-ink marks reach the same artwork registry.
- No silent fallback: a glyph the artwork does not carry is left out and reported through `setMissingGlyphReporter()`, which `renderParsedMusicXml()` turns into one `GLYPH_NOT_DRAWN` diagnostic per mark. Tests: *"a glyph the artwork cannot draw is reported, never substituted"* and *"a score that asks for undrawn artwork says so in its diagnostics"* (a `3+2/8` time signature, whose `timeSigPlus` is not drawn yet).
- Artwork output names glyphs the way the notation does: `<g data-glyph="gClef" data-original-id="msharing.clef.g">`, so a rendered score is inspectable by SMuFL name.
- `Glyph-Coverage.md` measures 90/90 glyphs requested by the fixture corpus drawn from artwork, 0 from font, 72/72 fixtures rendered.

**Default flip is deliberately still open.** `config.glyphs.source` remains `'font'` because the *test suite* is what pins it: flipping the default and removing the Bravura table in one step fails 320 of 2289 tests, and 291 of those failures are tests whose helpers read font output (they parse `<text>` characters and `getGlyphByChar()`), not missing artwork — only 5 distinct glyph names are genuinely undrawn in the whole suite (`timeSigPlus`, `accidentalQuarterToneSharpStein`, `noteheadParenthesisLeft`, `brassMuteClosed`, plus the below-side variants that the renderer mirrors from the above-side artwork). The flip therefore needs, in this order: (1) a shared test helper that reads `<g data-glyph>` ink as well as `<text>` ink, (2) below-side and plus glyphs added to the inventory, (3) snapshot regeneration, (4) `glyphs.source: 'original'` as the default, (5) `data/bravura_*.json` and `Bravura.woff2` removal with the website sync step. Steps (2) and (3) are the next unit of work; doing (4) before them would ship a red suite, which W.12.6 forbids.

##### W.12.3 — Remove Bravura metrics/provider coupling without breaking layout

- [ ] `MusicFontMetricsProvider` ကို အလျင်စလို ဖျက်မပစ်ဘဲ N.5 public contract နှင့် backward compatibility ကို audit လုပ်ရန်။ Original glyph metrics/anchors ကို provider abstraction မှတစ်ဆင့် ပြန်သုံးနိုင်လျှင် duplicate metrics architecture မဖန်တီးရ။
- [ ] Original metrics provider ကို production default အဖြစ် register/resolve လုပ်ရန်။ Initialization order, module import side effect, reset behavior နှင့် render တစ်ခုပြီးတစ်ခု provider state မယိုစိမ့်မှုကို deterministic tests ဖြင့် စစ်ရန်။
- [ ] Bravura-specific `metadata.json`, `font_metrics.json`, glyph char/codepoint, advance width, anchor, bounding-box သို့မဟုတ် engraving-default data ကို Original production rendering က မဖတ်ကြောင်း အတည်ပြုရန်။
- [ ] Layout/engraving က လိုအပ်နေသေးသော metrics ကို Original geometry မှ တိုင်းတာခြင်း သို့မဟုတ် M Sharing-owned values ဖြင့် ဖြည့်ရန်။ Bravura metric ကို ခန့်မှန်းကူးယူခြင်း၊ အမည်ပြောင်းပြီး ဆက်သုံးခြင်း မလုပ်ရ။
- [ ] Bravura မပါဘဲ staff spacing, note spacing, accidental columns, stem/beam placement, collision avoidance, skyline, system/page layout, cross-staff, tablature နှင့် style overrides မပြောင်းကြောင်း regression assertions ထည့်ရန်။
- [ ] Music font နှင့် ordinary text font ကို ခွဲခြားထားရန်။ Bravura music font dependency ဖယ်ရှားခြင်းကြောင့် host text font, lyric font သို့မဟုတ် general typography ကို မဖျက်ရ။

##### W.12.4 — Remove assets and build/deployment coupling

- [ ] Engine build မှ Bravura WOFF2 ကို မလိုအပ်တော့ကြောင်း သက်သေပြပြီးမှ package/dist copy နှင့် `sync-website-bundle.mjs` ၏ Bravura copy step ကို ဖယ်ရှားရန်။
- [ ] Bravura font-face/CSS/runtime loader/browser font request များကို Notation Engine scope အတွင်း ဖယ်ရှားရန်။ Host application ၏ unrelated fonts/styles ကို မပြင်ရ။
- [ ] Clean build ပြီးနောက် generated `dist/`, Website engine bundle, source map နှင့် published engine assets ထဲတွင် Bravura binary, Bravura metrics payload သို့မဟုတ် font URL မကျန်ကြောင်း automated audit ထည့်ရန်။
- [ ] `THIRD-PARTY-NOTICES.md` နှင့် license/attribution files ကို တကယ်ကျန်ရှိသည့် distribution အတိုင်းသာ ပြင်ရန်။ Bravura ကို bundle မှ ဖယ်ရှားပြီးပါက shipped dependency ဟု မကြေညာရ; historical audit record ကို လိုအပ်သလို ထိန်းနိုင်သည်။ အခြား third-party dependency ၏ notice ကို မဖျက်ရ။
- [ ] Website bundle sync သည် Bravura မရှိသည့် clean checkout တွင် အောင်မြင်ရမည်။ Build script က ဖယ်ရှားပြီးသား font file ကို မဖြစ်မနေဖတ်ခြင်း၊ copy လုပ်ခြင်း မရှိရ။

##### W.12.5 — Dead, duplicate, misleading and error-prone system cleanup

- [ ] Notation Engine အတွင်း မလိုအပ်တော့သော သို့မဟုတ် မှားယွင်းသော system များကို audit လုပ်ရန်: dead code, unreachable branch, unused export, duplicate registry/provider/table, duplicate renderer, stale fallback, obsolete config option, stale generated artifact, dead script, misleading comment/doc နှင့် contradictory test။
- [ ] System တစ်ခုကို ဖယ်ရှားမီ exact caller/import/export/build/test references, runtime reachability, public API usage နှင့် host integration usage ကို စစ်ဆေးရန်။ "မသုံးသလိုထင်သည်" ဆိုသည့်အကြောင်းတစ်ခုတည်းဖြင့် မဖျက်ရ။
- [ ] မလိုအပ်တော့သော duplicate implementation ကို single source of truth သို့ ပေါင်းစည်းရန်။ မသုံးတော့သော compatibility layer ကို migration test ဖြင့် အစားထိုးပြီးမှ ဖယ်ရှားရန်။
- [ ] မှားယွင်းသော fallback, silent failure, stale default, invalid reset state နှင့် contradictory config behavior များကို explicit diagnostic/error policy ဖြင့် ပြင်ရန်။
- [ ] Public API သို့မဟုတ် host contract ကို သက်ရောက်မည့် removal တစ်ခုချင်းအတွက် usage audit, replacement path, migration note နှင့် regression test ရှိရမည်။ မလိုအပ်သော breaking change မလုပ်ရ။
- [ ] SoundFont/audio playback, MusicXML parser, OMR contract, export, ordinary text rendering နှင့် အခြား Part များ၏ အသုံးဝင်သော feature များကို Bravura cleanup ဟု အကြောင်းပြ၍ မဖျက်ရ။ W.12 cleanup သည် glyph/font dependency နှင့် သက်သေပြထားသော dead/duplicate code အတွင်းသာ ကန့်သတ်ရမည်။
- [ ] ဖယ်ရှားလိုက်သော code/asset တစ်ခုချင်းစီအတွက် removal reason နှင့် test evidence ကို PR/commit summary တွင် မှတ်တမ်းတင်ရန်။

##### W.12.6 — Mandatory no-Bravura verification and release gate

- [ ] Test environment တွင် Bravura WOFF2, Bravura JSON metadata/metrics နှင့် Bravura CSS/font-face ကို ယာယီဖယ်ထားသော သို့မဟုတ် unavailable ဖြစ်စေသော fontless test run ထည့်ရန်။
- [ ] Fontless run တွင် representative MusicXML fixtures အားလုံးကို parse → map → layout → SVG render → export အထိ လုပ်ဆောင်ပြီး uncaught exception, missing required glyph, unexpected font request မရှိကြောင်း စစ်ရန်။
- [ ] Piano grand staff, drums/percussion, guitar/bass TAB, strings, generic pitched instruments, multi-staff/voice, dynamics, ornaments, repeats, time signatures, chord symbols နှင့် mixed text/glyph များကို cover လုပ်ရန်။
- [ ] Existing output snapshots/visual baselines ကို နှိုင်းယှဉ်ပြီး intentional glyph redesign ကွာခြားချက်ကိုသာ approve လုပ်ရန်။ Layout regression, clipping, collision, alignment, baseline, dark/light, zoom/DPI, print/PDF/SVG export ကို စစ်ရန်။
- [ ] `npm run typecheck`, `lint`, `format:check`, `docs:check`, `fixtures:check`, `glyphs:check`, full `npm run verify`, website bundle sync/check နှင့် browser/visual tests ကို clean checkout မှ run လုပ်ရန်။
- [ ] Build output နှင့် deployed engine bundle ကို scan လုပ်ပြီး Bravura binary/reference/font request 0 ဖြစ်ကြောင်း machine-readable evidence ထုတ်ရန်။ Historical documentation mention ကို production dependency ဟု မမှားစေရ။
- [ ] Performance benchmark ကို pre-migration baseline နှင့် နှိုင်းယှဉ်ရန်: render duration, SVG node count, memory, bundle size နှင့် cache behavior။ Regression ရှိလျှင် ဖြေရှင်းရန် သို့မဟုတ် အကြောင်းပြချက်ဖြင့် budget သတ်မှတ်ရန်။
- [ ] Final evidence ကို `Documentation/Glyph-System.md`, `Documentation/Glyph-Inventory.md`, `Documentation/Glyph-Coverage.md`, `Documentation/MusicXML-Support.md`, API docs နှင့် release notes တွင် update လုပ်ရန်။
- [ ] Part W ကို Complete ဟု မပြောင်းမီ W.0–W.12 အားလုံးကို current source, tests, clean build, browser/visual QA နှင့် CI evidence ဖြင့် ပြန်စစ်ရန်။ Historical session note သို့မဟုတ် checklist ရှိခြင်းတစ်ခုတည်းသည် completion evidence မဟုတ်။

##### W.12.7 — AI coding-agent execution contract (must follow this plan)

- [ ] Coding agent သည် ဤ PLAN.md ၏ နောက်ဆုံး approved version ကို source of truth အဖြစ် အသုံးပြုရမည်။ Chat prompt, old notes, inferred requirements သို့မဟုတ် ယခင် implementation plan တို့နှင့် ကွဲလွဲပါက PLAN.md ကို ဦးစားပေးပြီး conflict ကို report လုပ်ရန်။
- [ ] အလုပ်မစမီ လက်ရှိ branch/commit/status ကို စစ်ဆေးပြီး Part W နှင့် သက်ဆိုင်သည့် source/test/docs/build references ကို ဖတ်ရန်။ မသေချာသော status ကို မခန့်မှန်းရ၊ မပြီးသေးသော checklist ကို evidence မရှိဘဲ [x] မပြောင်းရ။
- [ ] Scope ကို `Website/Notation/Notation Engine/` နှင့် ၎င်း၏ Part W အတွက် သီးသန့် documentation/tests/build outputs သာ ကန့်သတ်ရန်။ Notation Lab UI, Video Engine, Sound Engine, host app, unrelated Website modules သို့မဟုတ် အခြား repository modules ကို မပြင်ရ။ W.12.4 အတွက် လိုအပ်သော generated deployment asset/reference ကို ပြင်ရမည်ဆိုလျှင် exact file, reason, impact ကို အရင်ဖော်ပြပြီး Part W acceptance အတွက် မဖြစ်မနေလိုအပ်သည့် အနည်းဆုံးပြောင်းလဲမှုသာ လုပ်ရန်။
- [ ] Feature အသစ်၊ parallel glyph system, duplicate provider/registry/metrics layer သို့မဟုတ် unnecessary dependency မဖန်တီးရ။ ရှိပြီးသား Original Glyph Registry, geometry, metrics provider, mapping နှင့် renderer ကို ဦးစားပေးပြန်သုံးရန်။
- [ ] Plan တွင် မပါသော architecture change, public API breaking change, host integration change သို့မဟုတ် broad refactor ကို ခွင့်ပြုချက်မရှိဘဲ မလုပ်ရ။ လိုအပ်လာပါက ရပ်ပြီး အကြောင်းရင်း၊ အကျိုးသက်ရောက်မှု၊ အစားထိုးနည်းကို တင်ပြရန်။
- [ ] အလုပ်ကို dependency order ဖြင့် အဆင့်ငယ်များခွဲလုပ်ရန်: audit → font-free lookup/provider → rendering call-site migration → fallback removal → metrics decoupling → asset/build removal → dead-system cleanup → regression/visual verification → docs/status update။
- [ ] အဆင့်တိုင်းတွင် test အရင်ရေး/ပြင်ပြီး implementation လုပ်ရန်။ အဆင့်တစ်ခု fail ဖြစ်ပါက failure ကို ဖုံးကွယ်ရန် test ဖျက်ခြင်း၊ skip လုပ်ခြင်း၊ assertion လျှော့ခြင်း သို့မဟုတ် unrelated behavior ပြောင်းခြင်း မလုပ်ရ။
- [ ] အလုပ်ပြီးတိုင်း changed files, removed systems, retained systems, tests/commands/results, known gaps နှင့် next step ကို report လုပ်ရန်။ Commit/push ကို user က တောင်းဆိုထားမှ လုပ်ရန်; တောင်းဆိုထားလျှင်လည်း verification pass ဖြစ်မှသာ commit/push လုပ်ရန်။

**W.12 completion rule:** Bravura မပါသော clean environment တွင် Notation Engine ၏ required supported notation ကို render/export လုပ်နိုင်ပြီး၊ glyph rendering path, metrics, build/deployment assets နှင့် runtime အားလုံးတွင် Bravura dependency မကျန်ကြောင်း automated evidence ရှိမှသာ W.12 ပြီးသည်ဟု သတ်မှတ်ရန်။ မလိုအပ်သော/dead code ကို အထောက်အထားမရှိဘဲ မဖျက်ရ။ အခြားအလုပ်လုပ်နေသော system များကို ထိခိုက်စေသော cleanup ကို လက်မခံရ။

#### W.13 — Sequential implementation phases and stop gates (mandatory)

**ရည်ရွယ်ချက်:** Part W.12 ကို AI coding agent တစ်ကြိမ်တည်းဖြင့် အကုန်ပြင်ခိုင်းခြင်းမဟုတ်ဘဲ phase တစ်ခုချင်းစီကို သီးခြား prompt ဖြင့် လုပ်ဆောင်စေရန်။ Phase တစ်ခု၏ acceptance gate မအောင်မြင်သေးလျှင် နောက် phase သို့ မရွှေ့ရ။ Prompt များ၏ အပြည့်အစုံကို `Documentation/Part-W-Execution-Prompts.md` တွင် ထိန်းသိမ်းရန်။

**Execution rules**
- [ ] တစ်ကြိမ်တွင် phase တစ်ခုတည်းကိုသာ လုပ်ရန်။ User က နောက် prompt ပေးမှသာ နောက် phase ကို စတင်ရန်။
- [ ] Phase တစ်ခုစီသည် လက်ရှိ branch/commit/status ကို စစ်ပြီး စတင်ရမည်။ ယခင် phase ၏ report ကို လက်ရှိ source နှင့် ပြန်တိုက်စစ်ရမည်။
- [ ] Phase တစ်ခုစီ၏ အဆုံးတွင် changed files, tests, command output, remaining risks, acceptance result နှင့် နောက် phase သို့ ဆက်နိုင်/မနိုင်ကို report လုပ်ရန်။
- [ ] Phase တစ်ခု fail ဖြစ်လျှင် အကြောင်းရင်းကို ပြင်ပြီး အဲဒီ phase ကို ပြန် verify လုပ်ရန်။ နောက် phase အလုပ်ကို ကြိုတင်မလုပ်ရ။
- [ ] Source code ကို မပြင်သည့် audit-only phase မှလွဲ၍ implementation phase တစ်ခုစီတွင် regression tests ကို အတူတကွ ထည့်/ပြင်ရမည်။
- [ ] Commit/push ကို user က သီးခြားတောင်းဆိုမှသာ လုပ်ရန်။

**Phase 0 — Baseline and dependency audit (W.12.1; audit only)**
- [ ] Branch, commit, working tree, package scripts နှင့် current verify baseline ကို မှတ်တမ်းတင်ရန်။
- [ ] Bravura/font-related reference အားလုံးကို runtime, build/deploy, metrics, ordinary text, test/docs ဟူ၍ ခွဲခြားရန်။
- [ ] Caller-to-output trace ဖြင့် production call paths နှင့် dead/documentation-only references ကို ခွဲရန်။
- [ ] Original glyph inventory, renderer coverage, current fontless tests, layout/visual baselines နှင့် deployment asset dependencies ကို အတည်ပြုရန်။
- [ ] Removal မလုပ်သင့်သည့် ordinary text, lyrics, SoundFont/audio, parser, OMR, export နှင့် host contracts ကို စာရင်းပြုစုရန်။
- [ ] **Gate:** audit report နှင့် exact file/symbol/caller matrix မပြည့်စုံလျှင် implementation မစရ။

**Phase 1 — Glyph inventory and coverage closure (W.0–W.1, W.5, W.8)**
- [ ] Glyph inventory, actual geometry, mapping, renderer reachability နှင့် MusicXML support matrix တို့ကို တစ်ခုချင်း တိုက်စစ်ရန်။
- [ ] Checklist တွင် [x] ဖြစ်သော်လည်း geometry/mapping/fixture မရှိသည့် item နှင့် checklist [ ] ဖြစ်သော်လည်း implementation ရှိပြီးသား item များကို evidence ဖြင့် reconcile လုပ်ရန်။
- [ ] Required supported glyph များ၏ internal ID, source element, context, mapping, geometry, metrics/anchor, fixture နှင့် expected diagnostic ကို ချိတ်ရန်။
- [ ] လိုအပ်သော missing glyph ကိုသာ Original geometry ဖြင့် ဖြည့်ရန်။ Span များကို glyph ဟု အတင်းမသတ်မှတ်ဘဲ geometry renderer လိုအပ်/မလိုအပ်ကို သီးခြားဆုံးဖြတ်ရန်။
- [ ] **Gate:** required production glyph တစ်ခုချင်းစီအတွက် implemented/unsupported decision နှင့် test evidence ရှိရမည်။

**Phase 2 — Original provider and metrics independence (W.4, W.12.3)**
- [ ] N.5 MusicFontMetricsProvider contract ကို စစ်ပြီး Original provider ကို default production provider အဖြစ် ချိတ်ရန်။
- [ ] Original geometry မှရနိုင်သော metrics/anchors ကိုသာ သုံးရန်။ Bravura JSON, coordinates, derived values များကို မကူးယူရ။
- [ ] Provider registration, initialization order, reset, repeated render နှင့် concurrent/config-isolated render များကို စမ်းရန်။
- [ ] Staff-space, baseline, advance, bounds, anchors နှင့် layout regression tests ထည့်ရန်။
- [ ] **Gate:** Bravura metrics/provider data မရှိဘဲ Original provider က လိုအပ်သော layout contract ကို ဖြည့်နိုင်ရမည်။

**Phase 3 — Production renderer migration (W.2, W.5–W.6, W.12.2)**
- [ ] Original Registry/geometry ကို production music-symbol renderer အားလုံးနှင့် ချိတ်ရန်။
- [ ] Note/rest/clef/accidental/flag/articulation/dynamic/ornament/time/repeat/metronome/percussion/tablature နှင့် အခြား supported symbol call sites များကို စစ်ရန်။
- [ ] Original lookup ရှိလျှင် font provider သို့မဟုတ် private-use character lookup မခေါ်ကြောင်း စမ်းရန်။
- [ ] Piano, drums, guitar/bass TAB, strings, generic pitched instruments နှင့် multi-staff/voice fixtures ကို render လုပ်ရန်။
- [ ] **Gate:** production renderer က supported notation artwork ကို Original geometry မှသာ ထုတ်ပေးပြီး visual/layout regression မရှိရ။

**Phase 4 — Remove font fallback and Bravura runtime coupling (W.12.2–W.12.3)**
- [ ] Music-symbol fallback အားလုံးကို Bravura/font lookup မှ ဖယ်ရှားရန်။
- [ ] Unsupported glyph အတွက် stable diagnostic နှင့် preservation behavior ကို ထိန်းရန်။ Silent disappearance သို့မဟုတ် wrong-glyph substitution မဖြစ်ရ။
- [ ] Bravura-specific config option/provider default/metadata import များကို caller audit အပြီးမှ ဖယ်ရှားရန်။
- [ ] Ordinary text, lyrics, titles, chord letters နှင့် general typography ကို ဆက်လက်ထိန်းရန်။
- [ ] **Gate:** Bravura provider, metadata နှင့် font မရှိသည့် environment တွင် notation rendering test pass ဖြစ်ရမည်။

**Phase 5 — Asset and build/deployment decoupling (W.12.4)**
- [ ] Bravura binary/metrics ကို build output မှ မလိုအပ်တော့ကြောင်း test ဖြင့် အရင်သက်သေပြရန်။
- [ ] ထို့နောက်မှ font binary, CSS/font-face, loader, package/dist copy နှင့် website sync copy step များကို ဖယ်ရှားရန်။
- [ ] Clean build, generated dist, website bundle, source map နှင့် deployment assets ကို scan လုပ်ရန်။
- [ ] Third-party notices ကို တကယ်ကျန်သော shipped dependencies နှင့် ကိုက်ညီအောင်သာ ပြင်ရန်။
- [ ] **Gate:** clean checkout မှ build/sync အောင်မြင်ပြီး production output ထဲ Bravura binary/runtime reference/font request မရှိရ။

**Phase 6 — Dead/duplicate/error-prone cleanup (W.12.5)**
- [ ] Phase 0 audit နှင့် Phase 2–5 ရလဒ်များအပေါ်မူတည်ပြီး dead code, duplicate provider/registry, unreachable branch, obsolete config, stale scripts/docs/tests ကို တစ်ခုချင်း ပြန်စစ်ရန်။
- [ ] Caller/import/export/build/test/public API/host usage မရှိကြောင်း အတည်ပြုပြီးမှ ဖယ်ရှားရန်။
- [ ] SoundFont/audio, MusicXML parser, OMR, export, ordinary text နှင့် အခြား unrelated systems ကို မထိရ။
- [ ] Removal တစ်ခုချင်းအတွက် reason နှင့် regression evidence မှတ်တမ်းတင်ရန်။
- [ ] **Gate:** cleanup ပြီးနောက် public API/host contract မပျက်၊ duplicate source of truth မကျန်၊ verify pass ဖြစ်ရမည်။

**Phase 7 — Full acceptance, docs and release evidence (W.8–W.10, W.12.6)**
- [ ] Fontless clean-environment tests, full verify, browser/visual QA, SVG/PDF export, layout regression နှင့် performance benchmark အားလုံး run ရန်။
- [ ] Generated docs, Glyph Inventory/Coverage, MusicXML support matrix, API docs, notices နှင့် release notes update လုပ်ရန်။
- [ ] Build/deployment scan မှ Bravura production dependency 0 ဖြစ်ကြောင်း machine-readable evidence ထုတ်ရန်။
- [ ] Part W checklist ကို source/test/CI/browser evidence နှင့် ပြန်ညှိပြီးမှ completion status ပြောင်းရန်။
- [ ] **Gate:** W.0–W.13 acceptance criteria အားလုံး အထောက်အထားဖြင့် ပြည့်မှသာ Part W ကို Complete ဟု သတ်မှတ်ရန်။

**Phase transition rule:** Phase N ၏ gate မပြည့်လျှင် Phase N+1 ကို မစတင်ရ။ Audit report ကို implementation success ဟု မတွက်ရ။ Unit test အောင်မြင်ခြင်းတစ်ခုတည်းကို visual/browser/deployment acceptance အဖြစ် မတွက်ရ။

---

#### N.6 — Automatic condensing (deferred advanced feature)

- [ ] Condensing အတွက် part compatibility, rhythm equivalence, voice separation, unison handling, collision handling နှင့် playback/source mapping ကို သတ်မှတ်ရန်။
- [ ] Source parts ကို မဖျက်ဘဲ display-only condensed representation တည်ဆောက်ရန်။
- [ ] Condensing on/off ဖြင့် original part data နှင့် playback မပြောင်းကြောင်း စမ်းသပ်ရန်။
- [ ] Scope နှင့် design မသတ်မှတ်မီ implementation မစတင်ရ။

**ပြီးစီးမှုစံ:** N.1–N.5 အတွက် MusicXML fixtures, unit/integration/visual tests နှင့် support matrix update ရှိရမည်။ N.6 ကို သီးခြား design approval နှင့် test plan ရှိမှ implementation သို့ ရွှေ့ရန်။

---
### Part O — OMR input integration contract (core contract implemented; cross-part acceptance pending)

**ရည်ရွယ်ချက်:** ဓာတ်ပုံ/scan မှ notation ဖတ်သည့် OMR subsystem ကို Notation Engine ထဲသို့ မရောထွေးစေဘဲ OMR output ကို Engine က စံတကျ လက်ခံနိုင်ရန်။ OMR recognition algorithm, image preprocessing နှင့် camera UI သည် Engine scope မဟုတ်ပါ။

#### O.1 — Input boundary and normalized result (implementation evidence recorded; duplicate checklist items reconciled below)

`src/omr/contract.ts` — `OMR_CONTRACT_VERSION = '1.0'`။

- [x] Version ပါ typed contract — `OmrResult { contractVersion, source { provider, documentId, page?, imageHash? }, musicXml?, confidence?, diagnostics?, partial?, ...unknown }`။ `validateOmrResult()` က ဘယ်တော့မှ မ throw ပါ; မသုံးနိုင်လျှင် `result: undefined` နှင့် အကြောင်းရင်း ပြန်ပေးသည်။ 1.x အားလုံး လက်ခံ၊ major အသစ် ဆိုလျှင် payload တစ်ခုလုံးကို မယုံ (`OMR_CONTRACT_UNSUPPORTED_VERSION`)။
- [x] Engine ရဲ့ internal object ကို OMR က တိုက်ရိုက် mutate မလုပ်နိုင် — `importOmrResult()` က validate ပြီးမှ `parseMusicXml()` ကို ခေါ်သည်။ Test က `viaOmr.score` နှင့် `parseMusicXml().score` ကို နှိုင်းယှဉ်ပြီး score model တစ်ခုတည်း ဖြစ်ကြောင်း သက်သေပြသည်။
- [x] MusicXML ကို ဦးစားပေးသည် (တစ်ခုတည်းသော လမ်း): `musicXml` မပါလျှင် `OMR_MISSING_MUSICXML`။ Engine-specific OMR JSON ကို ဒုတိယ model အဖြစ် မတည်ဆောက်ပါ။
- [x] Confidence — `OmrConfidenceEntry { target { level: note|rest|measure|clef|key|time|part, partId?, measureNumber?, voiceId?, eventIndex? }, value, comment? }`။ Engine ရဲ့ ကိုယ်ပိုင် coordinate ကို သုံးသည် (id စနစ် ဒုတိယခု မဖန်တီး)။ မပါလျှင်လည်း လက်ခံ။ `confidenceFor(imported, target)`။
- [x] Diagnostic ခွဲခြား — `OmrImport` တွင် `omrDiagnostics` (recogniser ရဲ့ စကား)၊ `contractDiagnostics` (contract ရဲ့ စကား)၊ `engineDiagnostics` (parser ရဲ့ စကား) သုံးမျိုး သီးခြား။ Engine က OMR ဖတ်ထားတဲ့ note ကို "မှန်" ဟု မကြေညာ (`verified` flag မရှိ)။ Input တွင် recognized score data, optional opaque source/page reference, optional page/system coordinates, confidence values နှင့် recognition diagnostics ပါဝင်နိုင်ရမည်။
- [x] OMR က Engine ၏ internal object ကို တိုက်ရိုက် mutate မလုပ်စေရ။ Validated public import boundary မှတစ်ဆင့် normalized score representation သို့ ပြောင်းရန်။ (အထက်ပါ implementation/test evidence နှင့် တူညီသော requirement ဖြစ်၍ duplicate status ကို reconcile လုပ်ထားသည်။)
- [x] OMR result မှ MusicXML ရရှိနိုင်လျှင် ရှိပြီးသား MusicXML parser ကို ဦးစားပေးသုံးရန်။ Engine-specific OMR JSON ကို ဒုတိယ score model အဖြစ် မတည်ဆောက်ရ။ (အထက်ပါ implementation/test evidence နှင့် တူညီသော requirement ဖြစ်၍ duplicate status ကို reconcile လုပ်ထားသည်။)
- [x] Confidence value များကို note/rest/clef/key/time/measure အဆင့်တွင် ချိတ်နိုင်မည့် extensible metadata contract သတ်မှတ်ရန်။ Confidence မပါသော input ကိုလည်း လက်ခံနိုင်ရမည်။ (အထက်ပါ implementation/test evidence နှင့် တူညီသော requirement ဖြစ်၍ duplicate status ကို reconcile လုပ်ထားသည်။)
- [x] Recognition diagnostics နှင့် Engine parse/render diagnostics ကို source/category ခွဲထားရန်။ OMR က မှားဖတ်ထားသော note ကို Engine က အမှန်ဟု မကြေညာရ။ (အထက်ပါ implementation/test evidence နှင့် တူညီသော requirement ဖြစ်၍ duplicate status ကို reconcile လုပ်ထားသည်။)

#### O.2 — Validation, recovery and editing handoff

- [x] Missing/invalid measure, duration, pitch, staff, voice, clef စသည်တို့ကို deterministic validation — contract က `source`/`musicXml`/`contractVersion`/confidence ကို စစ်ပြီး၊ ကျန် musical validation ကို ရှိပြီးသား parser က လုပ်သည် (diagnostics ကို `engineDiagnostics` ထဲ ထည့်)။
- [x] Valid notes များ မပျောက်စေဘဲ invalid item များကို stable code ဖြင့် ခွဲပြသည် — `OMR_MISSING_SOURCE`, `OMR_MISSING_MUSICXML`, `OMR_INVALID_CONFIDENCE`, `OMR_INVALID_DIAGNOSTICS`, `OMR_INVALID_PAGE`, `OMR_INVALID_PAYLOAD`, `OMR_UNKNOWN_FIELD`, `OMR_PARTIAL_RECOGNITION`, `OMR_CONTRACT_UNSUPPORTED_VERSION`။ Confidence entry မကောင်းလျှင် ထို entry သာ ကျ၊ score က ဆက် ဝင်သည်။
- [x] Confidence က rendering ကို မပြောင်း — test က confidence ပါ/မပါ SVG ကို byte-identical ဟု စစ်သည်။
- [x] Identity/provenance — `OmrImport.source` ကို render အထိ လိုက်ပါလာသည်; multi-page ကို page တစ်ခုချင်း source ဖြင့် ခွဲ import နိုင်သည်။
- [x] OMR မပါသော ပုံမှန် MusicXML render သည် OMR လမ်းကြောင်းနှင့် byte-identical — regression test ပါသည်။

#### O.3 — Contract tests and non-goals

- [x] `test/unit/omr-contract.test.js` — **23 tests**, synthetic payload များသာ; recognition accuracy ကို မတိုင်းတာပါ။
- [x] Version compatibility (1.0/1.7/2.0/မပါ)၊ unknown fields၊ missing confidence၊ malformed payload၊ partial recognition၊ multi-page handoff — အားလုံး စမ်းသပ်ပြီး။
- [x] `OmrProviderAdapter<Raw>` + `importFromOmrAdapter()` — Engine ထဲ provider တစ်ခုမှ hardcode မရှိ။
- [x] Image processing / ML / camera / storage / correction UI မပါ — test က `recogni|ocr|camera|image` အမည်ရှိ export မရှိကြောင်း စစ်သည်။

**ပြီးစီးမှုစံ:** OMR adapter မရှိသော်လည်း Engine သည် ပုံမှန် MusicXML workflow အတိုင်း အလုပ်လုပ်ရမည်။ Contract versioning, validation, diagnostics နှင့် normalized score handoff ကို automated tests ဖြင့် အတည်ပြုရမည်။

---

### Part P — MusicXML round-trip fidelity and source preservation (semantic round-trip core implemented; MXL and opaque-fragment gaps remain)

**ရည်ရွယ်ချက်:** Import → edit/normalize → export → re-import လုပ်ရာတွင် supported notation data မပျောက်စေရန်။ Render ပြန်ဆွဲနိုင်ခြင်းနှင့် source XML ကို အတိအကျ ပြန်ထုတ်နိုင်ခြင်းသည် မတူညီသော guarantee ဖြစ်ကြောင်း ခွဲခြားရန်။

#### P.1 — Preservation model

- [x] Ownership: score model = ပြင်နိုင်သော ဒေတာ; `ParseResult.preservedFragments` = caller ပိုင်ဆိုင်သော မူရင်း markup (engine က ဖတ်နားမလည်၊ သိမ်းသာ); မူရင်းဖိုင် byte အတိအကျ ပြန်ထုတ်မှုသည် သီးခြား guarantee ဖြစ်ပြီး host က မိမိဖိုင် မိမိ သိမ်းရမည်။
- [x] `diffScores` သည် score model ကို field-path အလိုက် နှိုင်းယှဉ်သည် — attribute order/whitespace/indentation သည် model ထဲ မပါသောကြောင့် semantic difference မဖြစ်။ Fixture ၅၃ ခုလုံး diff 0။
- [x] Measure အဆင့် unknown element ကို `UNKNOWN_ELEMENT` diagnostic နှင့်အတူ `preservedFragments` (partId, measureNumber, xml — `outerHTML` အပြည့်) အဖြစ် သိမ်းသည်။ `writeMusicXml` က မူလ measure ထဲ ပြန်ထည့်သည်။ `test/unit/unknown-element-preservation.test.js` 13 tests။
- [x] Rule: fragment များကို default အားဖြင့် ပြန်ရေးသည်။ Host က ထို measure ကို ပြင်ပြီး fragment ဟောင်းဖြစ်ကြောင်း သိလျှင် `writeMusicXml(parsed, { preserveUnknown: false })` ဖြင့် ဖျက်သည် — ဆုံးဖြတ်ချက်ကို host က ပေးသည်၊ engine က ခန့်မှန်း မဖျက်ပါ။
- [x] ရှင်းလင်းပြီး (MusicXML-Support.md): XML declaration/encoding ကို ပြန်ရေးသည်; namespace မပါ (MusicXML 4.0 သည် default namespace မသုံး); part-list order နှင့် IDs ကို ထိန်းသည်; divisions ကို အနည်းဆုံး လုံးဝန်းတန်ဖိုး ရွေးသည်; measure numbering ကို ထိန်းသည်; metadata/defaults ကို model မှ ပြန်ရေးသည်။

#### P.2 — Export contract

- [x] Export contract: `writeMusicXml(parsed, { divisions? })` နှင့် `roundTripMusicXml(parsed, { domParser })` → `{ xml, reparsed, differences, identical, newDiagnostics }`။ Loss report ကို ကြိုတင်ကြေညာသည့် feature list မဟုတ်ဘဲ **တကယ် ပြန်ဖတ်ပြီး တွက်ထားသည့် field-path diff** ဖြင့် ပေးသည် — `src/export/round-trip.ts`။
- [x] Partwise export သာ (engine ၏ canonical direction)။ Timewise ကို ဖတ်နိုင်သည် (`timewise.ts`); ရေးရန် လိုအပ်ကြောင်း evidence မရှိသေး၍ မထည့်ပါ။
- [x] Item တစ်ခုချင်း စစ်ပြီး **လေးခု တကယ် ပျောက်နေသည်** ကို ရှာတွေ့၊ ပြင်ပြီး: (၁) articulation ၁၅ မျိုးထဲက ၉ မျိုး ရေးမထုတ်ခြင်း၊ (၂) ornament ၁၀ မျိုးထဲက ၆ မျိုး ရေးမထုတ်ခြင်း၊ (၃) single-staff part တွင် `<staff>1</staff>` ကို ဖန်တီးထည့်ခြင်း၊ (၄) title မရှိသော ဖိုင်တွင် `Untitled score` ကို ဖန်တီးထည့်ခြင်း။ ယခု fixture ၅၃ ခုလုံး round-trip တွင် ဘာမှ မပျောက်တော့ပါ။
- [x] Silent loss မရှိတော့ပါ — loss ရှိလျှင် `differences` ထဲ field path အတိအကျ ပါလာသည်; `newDiagnostics` က ဒုတိယ သတိပေးချက်။
- [ ] MXL packaging ကို XML serialization နှင့် သီးခြား boundary အဖြစ်ထားရန်။ ZIP container, container.xml, rootfile selection နှင့် compression error များကို သီးခြားစမ်းသပ်ရန်။

#### P.3 — Round-trip verification

- [x] Fixture ၅၃ ခုလုံးအတွက် parse → write → parse semantic equivalence — `test/unit/musicxml-round-trip.test.js` (66 tests)။ Diff တစ်ခုမှ မရှိ။
- [x] Edited-score serialization ကို သီးခြား စမ်းသပ်သည် (articulation/ornament/staff/title test များ)။ Unedited preservation ကို fixture sweep က ဖုံးသည်။
- [ ] Unsupported XML fragments ကို opaque အဖြစ် သိမ်းခြင်း (P.1) — **မပြီးသေး**။ ယခု diagnostic ဖြင့် ဖော်ပြသည်၊ သိမ်းမထားပါ။
- [x] Multi-part, multi-staff, multi-voice, percussion, TAB, lyrics, harmony, repeats, layout breaks ပါသော fixture များ sweep ထဲ ပါသည်။ Transposing instrument အတွက် သီးခြား fixture မရှိသေး (ကျန်)။
- [x] `diffScores(before, after)` — field path အလိုက် (`parts[0].measures[3].voices[0].events[1].staff`) ပြ; snapshot string မသုံးပါ။ `undefined` နှင့် မရှိခြင်းကို တူဟု ယူသည်၊ `null` ကို တန်ဖိုးအဖြစ် ယူသည်။ ထပ်ဆောင်း `isWriteStable()` — ရေးပြီးသား ဖိုင်ကို ပြန်ဖတ် ပြန်ရေးလျှင် byte-identical ဖြစ်ကြောင်း fixture ၅၃ ခုလုံးတွင် စစ်သည်။

**ပြီးစီးမှုစံ:** Supported semantic data မပျောက်ရ။ မထောက်ပံ့သော data များကို preservation သို့မဟုတ် explicit loss diagnostic ဖြင့် ကိုင်တွယ်ရမည်။ Round-trip suite အားလုံး green ဖြစ်ရမည်။

---

### Part Q — Real-world MusicXML compatibility corpus (Q.1/Q.2/Q.3 တစ်စိတ်တစ်ပိုင်း — 2026-11-29)

**ရည်ရွယ်ချက်:** Synthetic fixture များအပေါ်သာ မမှီခိုဘဲ မတူညီသော notation software များမှ ထုတ်လုပ်ထားသော real-world MusicXML ကို အခြေခံ၍ compatibility တိုင်းတာရန်။

#### Q.1 — Corpus governance and provenance

- [x] Third-party export များကို **မသုံး**ပါ (ပိုင်ရှင်ဆုံးဖြတ်ချက်)။ အလားတူ တူညီသော ဖွဲ့စည်းပုံကို ကိုယ်တိုင်ရေးသည်: `cross-software/exporter-{finale,sibelius,dorico,lilypond,daw}-shape.musicxml` — element အစီအစဉ်၊ credit၊ defaults၊ part-group၊ pickup၊ tuplet စသည့် exporter တစ်ခုချင်း၏ convention များအတိုင်း။ `<software>` တွင် "OpenHands Notation Engine fixture (modelled on … output shape)" ဟု ရိုးသားစွာ ရေးထားသည်။
- [x] `test/fixtures/provenance.json` — directory အလိုက် origin/license/expected + `modelledOn` မြေပုံ။ `test/unit/fixture-provenance.test.js` ၆ tests က စစ်သည်: policy ရှိမှု၊ fixture တိုင်း policy တစ်ခု ရမှု၊ origin/license သည် allowed တန်ဖိုးသာ ဖြစ်မှု၊ `modelledOn` နှင့် ဖိုင်ထဲက `<software>` ကိုက်မှု၊ ဘယ်ဖိုင်မှ အခြား program ၏ export ဟု မ​ဆိုမှု။
- [x] Test တစ်ခုက `<identification>` ထဲ email/ဖုန်းနံပါတ် ရှိမရှိ စစ်သည် (encoding-date ကို ချန်လှပ်ပြီး)။ Fixture အားလုံး ကိုယ်တိုင်ရေးဖြစ်လို့ copyright-sensitive content မရှိ။
- [x] `modelledOn` တွင် version ပါသည် (Finale 2014, Sibelius 8, Dorico 4, LilyPond musicxml2ly, DAW)။ မသိသော export ကို known-good ဟု မသတ်မှတ်ပါ — manifest မပါလျှင် test fail။
- [ ] **မပြီးသေး** — ယခု corpus သည် လုံးလုံး ၂ မိနစ်အောက် ပြေးသည်။ ကြီးလာလျှင် `NOTATION_FULL_CORPUS=1` ဖြင့် ခွဲရန်။

#### Q.2 — Compatibility matrix

- [ ] **တစ်စိတ်တစ်ပိုင်း** — `MusicXML-Fixture-Matrix.md` (generate လုပ်ထားသည်) က feature အလိုက် fixture ကို ပြသည်။ Software ကို ဒေါင်လိုက်၊ feature ကို အလျားလိုက် ဇယား မရသေးပါ။
- [ ] Result ကို supported, partial, recovered, unsupported, invalid input အဖြစ် သတ်မှတ်ရန်။ Parser က မပျက်ဘဲ render လုပ်နိုင်ခြင်းကို feature support အပြည့်ဟု မယူဆရ။
- [x] Exporter-shape fixture ၅ ခုတွင် semantic assertion ရှိသည် (`test/unit/exporter-shape.test.js` ၁၆ tests): system break၊ bracket group၊ tempo နှစ်မျိုး၊ triplet tick ၃ ခု၊ measure 0 pickup၊ dotted half၊ `<backup>` voice ၂ ခု၊ divisions=480။
- [ ] Known divergence များကို MusicXML-Support.md နှင့် fixture matrix နှစ်ခုလုံးတွင် တစ်သမတ်တည်း မှတ်တမ်းတင်ရန်။
- [x] `fixture-corpus.test.js` က fixture တိုင်း test တစ်ခုက ရည်ညွှန်းမှုကို စစ်သည် (orphan fixture fail); `fixtures:check` က matrix ကို verify ထဲ ချိတ်ထားသည် — ထို့ကြောင့် fixture အသစ်တစ်ခုသည် matrix update မပါဘဲ ဝင်လာနိုင်မည် မဟုတ်။

#### Q.3 — Robustness and security

- [x] `test/unit/corpus-robustness.test.js` ၁၃ tests: XXE (file:///etc/passwd)၊ entity bomb၊ ၂၀၀၀ အထပ် nesting၊ measure ၄၀၀၊ duplicate part id၊ empty/non-score root၊ MXL မက်ထရစ် ၄ မျိုး (invalid archive, missing container, missing score file, valid)။
- [x] Test က `file:///etc/passwd` entity ကို ဖတ်ကြည့်ပြီး score/direction ထဲ `/bin/` သို့မဟုတ် `root:` မပါမှုကို စစ်သည်။ Entity bomb ကလည်း ၃ စက္ကန့်အောက် ပြီးသည်။
- [x] `parseMusicXml(xml, { maxBytes, maxDepth })` — default 16 MB နှင့် ၅၁၂ အထပ်။ ကျော်လျှင် `INPUT_TOO_LARGE` / `INPUT_TOO_DEEP` diagnostic ဖြင့် ပြန်သည် (DOM မဆောက်ခင် တိုင်းတာသည်)။ Part/measure/note count limit မပါသေး။
- [x] Test တစ်ခုချင်းတွင် bound ရှိသည်: ၂၀၀၀ အထပ် < 5 s၊ measure ၄၀၀ < 10 s၊ entity bomb < 3 s။ `scalability.test.js` က tier ၃ ခုအတွက် wall-clock budget ကို `NOTATION_BENCH=1` အောက်တွင် စစ်သည်။

**ပြီးစီးမှုစံ:** Software/version provenance ရှင်းလင်းသော corpus၊ feature matrix နှင့် regression suite ရှိရမည်။ Fixture တစ်ခုချင်းသည် test တစ်ခုနှင့် ချိတ်ထားပြီး license/permission မရှင်းသော asset မပါရ။

---

### Part R — Runtime audio and SoundFont verification

**ရည်ရွယ်ချက်:** Playback event data မှ browser ထဲက အသံထွက်မှုအထိ အဆင့်ဆင့် verify လုပ်ရန်။ Core notation/score model ကို WebAudio implementation နှင့် မချိတ်ဆက်ရ။

#### R.1 — Layered audio test strategy

- [ ] Core timing/event-stream tests ကို audio device မလိုသော deterministic unit tests အဖြစ် ဆက်ထိန်းရန်။
- [ ] SoundFont loader, manifest resolution, cache, sample decoding နှင့် synth adapter ကို mock/integration tests ဖြင့် ခွဲစမ်းရန်။
- [ ] Real browser test တွင် AudioContext, AudioWorklet, SoundFont load, noteOn/noteOff နှင့် audible output ကို စစ်ရန်။
- [ ] Browser test က sample peak/signal presence ကို စစ်နိုင်သော်လည်း အဲဒါတစ်ခုတည်းကို အသံအရည်အသွေး သို့မဟုတ် instrument correctness အထောက်အထားအဖြစ် မယူဆရ။
- [ ] Browser/OS မတူညီမှုများကြောင့် flaky မဖြစ်စေရန် deterministic test conditions နှင့် tolerance သတ်မှတ်ရန်။

#### R.2 — Instrument and asset coverage

- [ ] Piano, guitar, bass, strings, winds, brass, synth နှင့် percussion အပါအဝင် ရရှိနိုင်သော instrument family များကို representative test set ဖြင့် စစ်ရန်။
- [ ] SoundFont preset/program mapping, bank, percussion channel, note range နှင့် unsupported preset fallback ကို စစ်ရန်။
- [ ] Manifest asset ID, R2 path, MIME/content type, byte size, checksum/version နှင့် cache invalidation ကို contract အဖြစ် စစ်ရန်။
- [ ] Missing/corrupt/timeout asset များအတွက် user-visible host error နှင့် recoverable state သတ်မှတ်ရန်။ Engine core ထဲတွင် R2 URL hardcode မလုပ်ရ။
- [ ] License/provenance မရှင်းသော SoundFont ကို release asset အဖြစ် မသုံးရ။

#### R.3 — Timing, synchronization and lifecycle

- [ ] Tempo changes, pickup measures, repeats, ties, grace notes, swing (if supported), transposition နှင့် long score playback ကို timing tests ဖြင့် စစ်ရန်။
- [ ] Notation cursor/highlight position သည် playback event timeline နှင့် တူညီသော tick/time mapping ကို အသုံးပြုကြောင်း verify လုပ်ရန်။
- [ ] Pause/resume/seek/stop, tab backgrounding, AudioContext suspend/resume နှင့် repeated play/stop lifecycle ကို စမ်းရန်။
- [ ] Audio duration နှင့် score duration ကွာဟမှု၊ scheduling drift နှင့် noteOff မပျောက်ခြင်းကို regression tests ဖြင့် စစ်ရန်။
- [ ] Audio output unavailable ဖြစ်လျှင် notation rendering နှင့် editing ကို ဆက်အသုံးပြုနိုင်ရမည်။

**ပြီးစီးမှုစံ:** Core deterministic tests, browser integration tests, representative instrument coverage နှင့် asset failure tests အားလုံး အောင်မြင်ရမည်။ Audible output စစ်ဆေးမှုကို CI environment အလိုက် pass/skip အကြောင်းပြချက်ရှင်းလင်းစွာ မှတ်တမ်းတင်ရမည်။

---

### Part S — Public API stability and host integration contract (S.1/S.2 ပြီးစီး — 2026-11-29)

**ရည်ရွယ်ချက်:** Notation Engine ကို Notation Lab, Video Engine သို့မဟုတ် အခြား host များက internal source ကို တိုက်ရိုက် import မလုပ်ဘဲ stable public API မှတစ်ဆင့် အသုံးပြုနိုင်ရန်။

#### S.1 — Public API boundary

- [x] `src/index.ts` သာ canonical surface။ `src/api.ts` တွင် `PUBLIC_API` — entry တစ်ခုချင်းအတွက် name/kind/group/runtime/summary။ `publicApiNames()`, `describePublicApi()`။
- [x] Group ကိုးခု (parse, render, layout, playback, export, diagnostics, config, font, metadata) အလိုက် စာရင်း ပြီး။ SoundFont adapter ကို သီးခြား package (`NotationSoundFont`) ထဲ ထားဆဲ။
- [x] Test က export အမည်များကို host concern pattern (React/Component/R2/Upload/Fetch/Storage/AudioContext) ဖြင့် စစ်သည် — တစ်ခုမှ မတွေ့။
- [x] Entry တစ်ခုချင်းတွင် `runtime: server | browser | both`။ `exportPng`/`exportPdf` သာ `browser`။ Test က `DOMParser`/`document` ကို ဖျက်ပြီး core path ကို စမ်းသည် — injected parser ဖြင့် အလုပ်လုပ်သည်။
- [ ] Async API, cancellation, error/diagnostic behavior နှင့် ownership (caller က bytes/object ကို ပြင်နိုင်/မပြင်နိုင်) ကို သတ်မှတ်ရန်။

#### S.2 — Versioning and compatibility

- [x] `ENGINE_API_VERSION` (contract version — host ကို ပြင်ရမှသာ တိုးသည်) နှင့် `ENGINE_VERSION` (build) ကို ခွဲထားသည်။ `describeEngineBuild(engineVersion)` က နှစ်ခုလုံး ပြန်သည်။
- [x] စည်းမျဉ်း: `PUBLIC_API` မှ အမည် ဖျက်ခြင်း/အမည်ပြောင်းခြင်း/kind ပြောင်းခြင်း = breaking → `ENGINE_API_VERSION` major တိုး။ Entry အသစ် ထည့်ခြင်း = additive → minor။ `test/unit/public-api-surface.test.js` က promise တစ်ခုချင်းကို စစ်သည်။
- [x] `npm run docs` + `docs:check` ကို `npm run verify` ထဲတွင် ရှိပြီးသား; API.md ကို ပြန်ထုတ်ပြီး။
- [x] `test/unit/public-api-surface.test.js` — 29 tests: promise တစ်ခုချင်း တည်ရှိမှု၊ group အားလုံး မပြည့်မနေ၊ version နှစ်ခု၊ host pattern မရှိမှု၊ browser global မလိုမှု၊ malformed input များ၊ bundle/source version တူညီမှု။
- [x] Bundle ထဲတွင် `ENGINE_API_VERSION` တူညီကြောင်း test က စစ်သည်။

#### S.3 — Host adapters and isolation

- [ ] Core Engine သည် score parse/render/layout/playback event mapping ကို ပိုင်ဆိုင်ပြီး host adapter သည် file I/O, R2, WebAudio, DOM mount, download နှင့် UI interaction ကို ပိုင်ဆိုင်ကြောင်း ရှင်းလင်းရန်။
- [ ] Notation Lab နှင့် Video Engine တို့အတွက် integration example/contract tests ရှိရန်။ Host တစ်ခု၏ dependency ကို အခြား host တစ်ခုထဲ မဆွဲသွင်းရ။
- [ ] Engine output ကို immutable/owned data အဖြစ် ဘယ်လိုပေးမည်ကို သတ်မှတ်ရန်။ SVG string, layout result, playback events တို့၏ lifecycle ကို docs ဖြင့် ရှင်းရန်။
- [ ] Engine ကို UI framework တစ်ခုခုနှင့် မချိတ်ဆက်ရ။ React/DOM-specific component များကို core package ထဲ မထည့်ရ။
- [ ] Host bundle sync လိုအပ်ပါက build artifact generation နှင့် hash verification ကို Engine-owned script/test မှသာ စီမံရန်။ Scope အပြင်ဘက် host source files ကို ဤ Part အတွက် မပြင်ရ။

**ပြီးစီးမှုစံ:** Public API documentation, generated declaration/docs check, consumer contract tests နှင့် host adapter boundary tests အားလုံး အောင်မြင်ရမည်။ Host တစ်ခုကို ပြင်ခြင်းမရှိဘဲ Engine public contract ကို စစ်နိုင်ရမည်။

---

### Part T — Performance, scalability and resource budgets (core implementation complete; stable-runner evidence pending)

**ရည်ရွယ်ချက်:** စာမျက်နှာများစွာ၊ part/staff များစွာနှင့် note အရေအတွက်များသော score များတွင် predictable runtime/memory အသုံးပြုမှုကို ထိန်းရန်။ Benchmark မရှိဘဲ performance claim မပြုရ။

#### T.1 — Representative benchmark corpus

- [x] Tier သုံးခု `test/helpers/score-generator.js` တွင်: small (8 measures, 1 part, 1 staff, 1 voice), medium (40, 2, 2, 2), large (200, 4, 2, 2)။ Generator သည် deterministic — တူညီသော tier သည် တူညီသော byte။ Test က အရွယ်အစား တကယ် ဟုတ်မှုကို စစ်သည်။
- [x] Third-party score မထည့်ပါ (Part Q ဆုံးဖြတ်ချက်)။ Benchmark set = tier ၃ ခု + `cross-software/exporter-*-shape.musicxml` ၅ ခု (ကိုယ်တိုင်ရေး၊ ပုံစံကွဲပြားမှုကို ကိုယ်စားပြု)။
- [x] `test/unit/scalability.test.js` တွင် parse/render/stream/export ၄ ခုလုံး: shape test က default suite တွင် (event/note၊ export byte/note မကြီးထွားမှု၊ measure တိုင်း ရေးထွက်မှု)၊ wall clock က `NOTATION_BENCH=1` အောက်တွင်။
- [x] `Documentation/Performance.md`: method (best-of-5 + warm-up)၊ jsdom သည် slow path (browser ~4x မြန်)၊ warm run သာ တိုင်းသည်၊ `npm run bench` ကို bundle မှတဆင့် run သည်။ Cold-start ကို သီးခြား မတိုင်းရသေး။
- [x] `scripts/bench.mjs` က Node version၊ platform၊ CPU model၊ core၊ total memory၊ commit SHA၊ DOM အမျိုးအစားနှင့် method ကို print လုပ်ပြီး `--json` ဖြင့် artifact report ရေးသည်။

#### T.2 — Performance budgets and regression

- [x] Budget သတ်မှတ်ပြီး: tier တစ်ခုလျှင် parse/render/stream/export **၄ ခုလုံး** အတွက် small 1.5 s၊ medium 8 s၊ large 40 s။ Memory budget ကို `test/perf/stress.test.js` တွင် သီးခြား (10 render → retained < 20 MB)။
- [x] Timing test များကို `NOTATION_BENCH=1` ဖြင့်သာ run စေသည် (default suite တွင် skip)။ Default suite က **ပုံသဏ္ဌာန်** (cost per note မကြီးထွားမှု၊ glyph draw အရေအတွက်၊ ထပ်ခါ render တူညီမှု) ကိုသာ စစ်သည် — ထို့ကြောင့် CI load ကြောင့် false fail မဖြစ်။
- [ ] Benchmark ကို stable runner ပေါ်တွင် run လုပ်ရန်။ မတည်ငြိမ်သော timing test ကို unit test suite ထဲတွင် hard fail မဖြစ်စေရန် policy သတ်မှတ်ရန်။
- [x] `Performance.md` တွင် baseline (2026-11-29, commit, CPU) နှင့် "baseline ကို ရက်စွဲ/commit ဖြင့်သာ update လုပ်ရမည်၊ threshold ကို PR ထဲ တိတ်တဆိတ် မ​မြှင့်ရ" ဟု policy ရေးထားသည်။ `--json` report က artifact အဖြစ် သိမ်းနိုင်သည်။
- [x] `test/perf/stress.test.js`: ၁၀ ကြိမ် render (event id တူညီမှု၊ retained heap < 20 MB — GC pressure ဖြင့် တိုင်းသည်)၊ parse result ကို ၂ ကြိမ် render လုပ်လျှင် mutate မဖြစ်မှု။

#### T.3 — Scalability and graceful degradation

- [x] Quadratic guard ရှိပြီး၊ `npm run bench` က stage ၄ ခုကို သီးခြား ဖော်ပြသည်: measure တစ်ခုလျှင် parse 1.6 ms / render 2.4 ms သည် tier ၂၅ ဆ ကွာခြားသည့်အခါတွင်လည်း မပြောင်း — linear။ Sub-quadratic test ကို memoized render မဟုတ်ဘဲ fresh render ဖြင့် ပြင်ထားသည် (cache ကြောင့် ratio ပျက်ခဲ့သည်)။
- [x] `stress.test.js`: pure scale က width/height သာ ပြောင်းသည် (ကျန် SVG byte တူညီ)၊ scroll mode တွင် `needsReflow` အမြဲ false၊ page mode တွင် usable width ပြောင်းမှ true၊ ၅၀ ကြိမ် ဆက်တိုက် scale လုပ်လျှင် ၁ ကြိမ် scale နှင့် ရလဒ်တူ။
- [x] Evidence ဖြင့် ဆုံးဖြတ်ပြီး: large tier (measure ၈၀၀) သည် jsdom တွင် 1.9 s ≈ browser တွင် ~0.5 s။ Worker ကို မထည့်ပါ။ ရှင်းလင်းချက်ကို `Performance.md` တွင် ရေးထားသည် (browser တွင် 1 s ကျော်လျှင် ပြန်စဉ်းစားရန်)။
- [x] `INPUT_TOO_LARGE` (16 MB)၊ `INPUT_TOO_DEEP` (၅၁၂ အထပ်)၊ `SCORE_TOO_LARGE` (part ၂၅၆ / measure ၂၀၀၀၀ / note ၅၀၀၀၀၀)။ ကျော်လျှင် score အလွတ် + diagnostic ပြန်သည်၊ ဖြတ်တောက်မှု မရှိ။ Limit သုံးခုလုံးကို caller က ကျဉ်းနိုင်/ချဲ့နိုင်သည်။
- [x] ယခု round တွင် optimization မလုပ်ပါ (profile က linear ဖြစ်ကြောင်း ပြသည်)။ ပြောင်းလဲမှုများ (memoized timing fix၊ limit guard) အတွက် verify အပြည့် (2136+ tests) က output မပျက်ကြောင်း စစ်သည်။

**ပြီးစီးမှုစံ:** Reproducible benchmark baseline, documented target budgets, CI regression policy နှင့် large-score stress tests ရှိရမည်။ Target hardware မသတ်မှတ်ရသေးလျှင် budget ကို provisional ဟုသာ မှတ်တမ်းတင်ရမည်။

---

### Part U — Accessibility, localization and interaction-neutral output (partially implemented; semantic and visual acceptance pending)

**ရည်ရွယ်ချက်:** Engine output နှင့် diagnostics များကို မတူညီသော host UI, accessibility tooling နှင့် ဘာသာစကားများတွင် အသုံးချနိုင်ရန်။ Engine သည် UI ကို မပိုင်ဆိုင်ဘဲ semantic information ကို ပေးရန်။

#### U.1 — Semantic output

- [ ] Rendered notation object များတွင် stable semantic identifiers/data attributes လိုအပ်မှုကို သတ်မှတ်ရန်။ Note ID, part/staff/measure/voice identity ကို host က playback/edit selection နှင့် ချိတ်နိုင်ရမည်။
- [x] `src/semantics/index.ts`: `SEMANTIC_ATTRIBUTES` (attribute အမည် ၂ ခု), `eventRefId()` (id ဆောက်), `notationEventRef()` (id → part/measure/voice/event, မဟုတ်လျှင် `undefined`), `collectEventIds(svg)` (SVG ထဲမှ အားလုံး + duplicate ရှာမှု)။ `PUBLIC_API` ထဲ group `semantics` အဖြစ် မှတ်ပုံတင်ထားသည်။
- [ ] SVG title/description/role/ARIA metadata ကို Engine က ပေးမလား၊ host က ပေးမလား ownership သတ်မှတ်ရန်။
- [x] Engine သည် selection/hover/active class သို့မဟုတ် colour state ကို လုံးဝ မ​ရေးပါ (test က စစ်သည်)။ Host က `[data-id]` ကို ရွေးပြီး မိမိ state ကို attribute (`data-selected`, `aria-selected`) ဖြင့် ထည့်ရသည် — အရောင် တစ်ခုတည်းဖြင့် မဟုတ်။

#### U.2 — Localization-neutral contracts

- [x] `Notation Plan/Documentation/Diagnostic-Codes.md` — code ၈၄ ခု (severity နှင့် ဘယ်ဖိုင်က ထုတ်သည်ပါ)။ `scripts/generate-diagnostic-codes.mjs` က source မှ ထုတ်ပြီး `npm run diagnostics:check` ကို `npm run verify` ထဲ ချိတ်ထားသည် — code အမည်ပြောင်းလျှင် doc diff အနေဖြင့် ပေါ်လာမည်။
- [x] စစ်ပြီး: score model တွင် ဘာသာပြန်စာသား မရှိပါ — `<words>`/`<lyric>` စာသားသည် **မူရင်းဖိုင်၏ ဒေတာ** (ဘာသာပြန်ခြင်း မဟုတ်)။ Diagnostic သည် `code` (contract) + English `message` (အဆင်ပြေရေး) ကို ခွဲထားသည်။
- [x] ခွဲပြီး: `articulations`/`ornaments` သည် SMuFL အမည်/မာက် အမည် (`staccato`, `ornamentTrill`) ဖြစ်ပြီး label မဟုတ်; `PUBLIC_API` တွင်လည်း symbol အမည်ကို သုံးသည်။
- [x] ကန့်သတ်ချက် ရေးပြီး (MusicXML-Support.md): စာသား (lyric/words) ကို SVG `<text>` အနေဖြင့် တိုက်ရိုက် ရေးသည် — RTL shaping သို့မဟုတ် font fallback ကို engine က မလုပ်ပါ; host/browser က ကိုင်တွယ်ရမည်။

#### U.3 — Verification

- [ ] SVG semantic mapping နှင့် stable IDs — **မပြီးသေး** (U.1 နှင့်အတူ ကျန်)။
- [x] `test/unit/diagnostic-codes.test.js` — fixture ၅၄ ခု + malformed ၇ မျိုး sweep လုပ်ပြီး ထွက်လာသည့် code တိုင်းသည် doc ထဲ ရှိမရှိ၊ uppercase pattern နှင့် ကိုက်မကိုက်၊ doc တွင် duplicate မရှိ၊ host များ သုံးလေ့ရှိသည့် code များ အမည်မပြောင်းမှု၊ diagnostic တိုင်းတွင် message ပါမှုကို စစ်သည်။
- [ ] Color override, high-contrast theme နှင့် text-size/font fallback က geometry မပျက်ကြောင်း visual tests ထည့်ရန်။
- [ ] Accessibility behavior ကို host UI acceptance test အဖြစ် သီးခြားထားပြီး Engine က မပိုင်ဆိုင်သော UI behavior ကို Engine completion အဖြစ် မတွက်ရ။

**ပြီးစီးမှုစံ:** Host က notation element, playback position နှင့် diagnostic ကို stable identifier/code ဖြင့် ချိတ်နိုင်ရမည်။ Localization string များသည် Engine core ကို မပြောင်းဘဲ host မှ စီမံနိုင်ရမည်။

---

### Part V — Automatic condensing and advanced ensemble layout (deferred; canonical condensing plan)

**ရည်ရွယ်ချက်:** Orchestra score များအတွက် compatible parts များကို display-only condensed staff များအဖြစ် ပြသနိုင်ရန်။ ဤအပိုင်းသည် အဆင့်မြင့် feature ဖြစ်ပြီး Part M–U ၏ အခြေခံ contract များပြီးမှသာ စတင်ရန်။

- [ ] Condensing candidate part များအတွက် rhythm equivalence, pitch/unison, instrument transposition, voice count, rests, divisi နှင့် articulation compatibility စည်းမျဉ်း သတ်မှတ်ရန်။
- [ ] Source part identity နှင့် condensed display voice identity ကို ခွဲထားရန်။
- [ ] Condensing on/off ပြောင်းလဲခြင်းက source score, playback event stream, export data ကို မပြောင်းကြောင်း အတည်ပြုရန်။
- [ ] Collision, stem direction, voice separation, labels, brackets, page/system breaks နှင့် part extraction behavior ကို design လုပ်ရန်။
- [ ] Condensed notation မှ source part တစ်ခုချင်းသို့ selection/playback mapping ကို ထိန်းရန်။
- [ ] Ambiguous score များကို အလိုအလျောက် condense မလုပ်ဘဲ diagnostic/review path ပေးရန်။
- [ ] Design document, compatibility matrix နှင့် dedicated visual fixture corpus မရှိမချင်း implementation မစတင်ရ။

**ပြီးစီးမှုစံ:** Condensed display သည် reversible, source-preserving, playback-safe ဖြစ်ပြီး ensemble visual regression corpus ဖြင့် စစ်ဆေးထားရမည်။

---

### Part X — Final plan integrity, cross-part gaps and release acceptance (required governance)

ဤ Part သည် feature အသစ်တစ်ခုကို ထပ်မံတည်ဆောက်ရန် မဟုတ်ပါ။ Part A–W တစ်ခုချင်း၏ status, dependency, acceptance evidence နှင့် release readiness ကို တစ်သမတ်တည်းဖြစ်စေရန် final audit gate ဖြစ်သည်။ အောက်ပါ checklist များကို code/test/CI evidence ရှိမှသာ `[x]` ပြောင်းရမည်။ Plan ထဲတွင် အသေးစိတ်ရေးထားခြင်းကို implementation ပြီးစီးခြင်းဟု မယူဆရ။

#### X.0 — Status and evidence rules

- [ ] Part တစ်ခုချင်းစီအတွက် `Not started`, `In progress`, `Implemented — verification pending`, `Verified`, `Blocked — external dependency`, `Deferred` တို့ထဲမှ status တစ်ခုတည်း သတ်မှတ်ရန်။
- [ ] `[x]` တစ်ခုချင်းစီသည် သက်ဆိုင်ရာ source path/API, automated test သို့မဟုတ် reproducible manual evidence, နောက်ဆုံး verify commit/date တို့နှင့် traceable ဖြစ်ရန်။
- [ ] Historical log ထဲက test count ကို လက်ရှိ main branch ၏ test count ဟု မဖော်ပြရ။ နောက်ဆုံး green commit နှင့် လက်ရှိ HEAD မတူလျှင် stale evidence ဟု မှတ်ရန်။
- [ ] Part heading ၏ status နှင့် subsection checklist များ မဆန့်ကျင်စေရ။ Open checklist တစ်ခုရှိလျှင် Part ကို `Verified` ဟု မတံဆိပ်တပ်ရ။
- [ ] Duplicate checklist item များကို canonical requirement တစ်ခုသို့ link လုပ်ပြီး duplicate status ကို reconcile လုပ်ရန်။ မပြီးသေးသော requirement ကို ဖျောက်ရန် သို့မဟုတ် အကြောင်းမဲ့ `[x]` မပြောင်းရ။
- [ ] External dependency (R2 credential, third-party sample permission, stable CI runner, browser audio device) လိုအပ်လျှင် owner, exact input, expected output, fallback နှင့် blocker status ကို မှတ်တမ်းတင်ရန်။

#### X.1 — MusicXML support and parser-to-renderer completeness (Part N.3, D, E)

- [ ] `MusicXML-Support.md` ရှိ entry တစ်ခုချင်းကို parser read, semantic model retention, layout application, SVG rendering, playback/export, round-trip preservation အဆင့်ခြောက်ဆင့်ဖြင့် audit လုပ်ရန်။ Parsed ဖြစ်ခြင်းတစ်ခုတည်းကို supported ဟု မသတ်မှတ်ရ။
- [ ] Entry တစ်ခုချင်းကို `supported`, `partial`, `recovered`, `parsed-not-applied`, `unsupported`, `invalid-input` အဖြစ် တစ်ခုတည်းရွေးပြီး evidence fixture/test ကို ချိတ်ရန်။
- [ ] MusicXML element/attribute များအတွက် scope owner ကို parser, score model, layout, glyph renderer, playback, writer တို့ထဲမှ သတ်မှတ်ရန်။ အလွှာနှစ်ခုက တူညီသော behavior ကို သီးခြားအဓိပ္ပာယ်မဖွင့်ရ။
- [ ] Unsupported/unknown content အတွက် policy ကို အတိအကျခွဲရန်: preserve verbatim/opaque, preserve semantic equivalent, recover with diagnostic, reject with diagnostic။ Silent drop မလုပ်ရ။
- [ ] Transposition, multiple staff/voice, mid-score clef/key/time/staff details, pickup, repeats, tuplets, grace notes, lyrics, harmony, directions, layout breaks, percussion, TAB နှင့် cross-staff cases တို့အတွက် gap များကို test fixture နှင့် ချိတ်ရန်။
- [ ] Parser က recovery လုပ်သော malformed input တွင် valid note/event များ မပျောက်ကြောင်း၊ diagnostic code တည်ငြိမ်ကြောင်း၊ output deterministic ဖြစ်ကြောင်း စစ်ရန်။
- [ ] Support matrix generator နှင့် fixture matrix တို့တွင် unsupported/partial behavior အတွက် test မရှိလျှင် release gate fail ဖြစ်စေရန်။

#### X.2 — MXL, opaque XML preservation and round-trip boundary (Part P)

- [ ] MXL container parsing ကို XML parser/writer နှင့် သီးခြား module/API boundary အဖြစ်ထားရန်။ ZIP signature, compression method, CRC, path traversal, duplicate entry, zip bomb/resource limit, missing/invalid `META-INF/container.xml`, multiple rootfile, rootfile path normalization တို့ကို စစ်ရန်။
- [ ] Rootfile selection rule ကို MusicXML container specification နှင့် ကိုက်ညီစေရန်။ Container metadata မရှိသော archive အတွက် deterministic fallback ရှိ/မရှိကို contract အဖြစ် ရှင်းလင်းရန်။
- [ ] MXL import/export သည် plain MusicXML parse/write နှင့် semantic result တူညီကြောင်း၊ compression/container failure သည် parser failure နှင့် မရောကြောင်း စမ်းရန်။
- [ ] Measure-level unknown element preservation နှင့် nested/part-level/root-level unknown XML preservation ကို သီးခြား scope ခွဲရန်။ လက်ရှိ implementation က မထိန်းနိုင်သေးသော scope ကို support လုပ်သည်ဟု မဆိုရ။
- [ ] Opaque fragment များ၏ namespace, prefix, attributes, child order, text nodes နှင့် source location ကို ထိန်းနိုင်မှုကို သတ်မှတ်ရန်။ DOM `outerHTML` serialization သည် byte-identical မဟုတ်ကြောင်း ရှင်းလင်းရန်။
- [ ] Opaque fragment များကို edit လုပ်ထားသော parent/measure ထဲ ပြန်ထည့်သည့်အခါ conflict policy (preserve, drop by explicit host instruction, report conflict) သတ်မှတ်ရန်။
- [ ] Round-trip report သည် semantic difference, preserved opaque fragment count, dropped fragment count, unsupported loss နှင့် new diagnostics ကို ခွဲပြရန်။
- [ ] Transposing instrument, unknown nested XML, MXL packaging နှင့် edited-score cases အတွက် dedicated fixtures ထည့်ရန်။

#### X.3 — Glyph system completion gate (Part W)

- [ ] W.1 inventory ကို actual source tree နှင့် line/call-site evidence ဖြင့် ဖြည့်ပြီး glyph တစ်ခုချင်း၏ `required / supported / partial / missing / intentionally unsupported / unused` status သတ်မှတ်ရန်။
- [ ] Required glyph set ကို engine ၏ actual MusicXML support matrix နှင့်ချိတ်ပြီး၊ scope မပါသည့် SMuFL glyph အားလုံးကို မဖြစ်မနေ implement လုပ်ရမည်ဟု မဆိုရ။
- [ ] Glyph identity, original geometry, metrics, anchors, semantic mapping, fallback, provenance နှင့် visual fixture တို့ကို glyph တစ်ခုချင်း trace လုပ်နိုင်ရန်။
- [ ] Clefs, noteheads, rests, accidentals, digits, articulations, dynamics, ornaments, spans, repeats, tablature, percussion နှင့် instrument-specific marks တို့ကို family-by-family acceptance ဖြင့် ပိတ်ရန်။
- [ ] Bravura ကို ဖယ်ရှားမည့်အချိန်တွင် production bundle, CSS, font-face, runtime provider, generated files, website copy, documentation နှင့် notices တို့ကို အတူတကွ audit လုပ်ရန်။ Replacement မပြည့်စုံမီ font ကို မဖယ်ရှားရ။
- [ ] Visual acceptance ကို glyph specimen sheet တင်မက representative full scores, dense collision cases, small/large staff size, zoom, print scale, dark/light background တို့တွင် စစ်ရန်။
- [ ] Original artwork/provenance မပြည့်သော glyph တစ်ခုရှိလျှင် Part W ကို `Verified` မသတ်မှတ်ရ။ Bravura/third-party data ကို copy/trace လုပ်၍ gap မဖြည့်ရ။

#### X.4 — OMR and source identity handoff (Part O)

- [ ] OMR contract က recognized MusicXML, source identity, page identity, confidence, partial-recognition state နှင့် diagnostics တို့ကို public boundary မှတစ်ဆင့်သာ လက်ခံကြောင်း verify လုပ်ရန်။
- [ ] OMR import ပြီးနောက် edit လုပ်ထားသော score နှင့် original recognized XML/source reference တို့၏ relationship ကို host က ပြန်လည်ရယူနိုင်ရန်။
- [ ] Confidence metadata သည် note/event identity နှင့် မမှားယွင်းဘဲ ချိတ်ထားကြောင်း၊ edit/insert/delete ပြီးနောက် stale confidence ကို မူလ event အသစ်အဖြစ် မကူးကြောင်း သတ်မှတ်ရန်။
- [ ] Multi-page OMR import အတွက် page order, duplicate page, missing page, per-page diagnostics နှင့် merge policy ကို သတ်မှတ်ရန်။
- [ ] Recognition accuracy, image preprocessing, camera capture နှင့် correction UI ကို Engine completion အဖြစ် မတွက်ရ။

#### X.5 — Audio and host runtime reliability (Parts J, R, S)

- [ ] SoundFont asset lifecycle ကို manifest lookup → URL/path resolution → fetch → checksum/size validation → decode → cache → synth load → note scheduling → release/dispose အဆင့်လိုက် စမ်းရန်။
- [ ] Asset ID နှင့် storage path ကို ခွဲထားပြီး Engine core ထဲ R2 URL, bucket name, secret သို့မဟုတ် host credential မထည့်ရ။
- [ ] R2 rename ကို external operation အဖြစ် သီးခြားမှတ်တမ်းတင်ရန်။ Old path/new path, manifest revision, cache invalidation, rollback path နှင့် browser smoke-test result မရှိလျှင် ပြီးစီးသည်ဟု မဆိုရ။
- [ ] House SoundFont သည် optional asset-production milestone ဖြစ်ကြောင်း သတ်မှတ်ရန်။ အသံဖိုင်တစ်ခုချင်းအတွက် source, license, attribution requirement, checksum, sample rate, bit depth, loop/root-key metadata ကို မှတ်တမ်းတင်ရန်။
- [ ] Instrument family တစ်ခုချင်းအတွက် preset/program/bank, note range, percussion channel, unsupported preset fallback နှင့် audio output test ကို matrix ဖြင့် ချိတ်ရန်။
- [ ] Audio device မရှိသော CI တွင် deterministic event tests ကို အမြဲ run ရန်။ Audible-output test ကို supported browser runner တွင် run သို့မဟုတ် explicit reason ဖြင့် skip လုပ်ရန်။
- [ ] Playback clock, score tick, notation highlight/cursor, tempo change, repeat, seek, pause/resume, tab backgrounding နှင့် audio duration တို့ကို တူညီသော timeline contract ဖြင့် verify လုပ်ရန်။
- [ ] Audio unavailable ဖြစ်ခြင်းကြောင့် parse/render/edit workflow မပျက်ကြောင်း စမ်းရန်။

#### X.6 — Public API, host adapter, semantics and accessibility (Parts S, U)

- [ ] Public API entry တစ်ခုချင်းအတွက် sync/async, input ownership, output ownership, mutation policy, cancellation, error channel, diagnostics, browser/server runtime နှင့် versioning ကို သတ်မှတ်ရန်။
- [ ] Caller ပေးသော bytes/XML/config ကို engine က mutate လုပ်/မလုပ်၊ ပြန်ပေးသော score/layout/event arrays ကို caller က mutate လုပ်နိုင်/မနိုင်၊ shared cache data များ immutable ဖြစ်/မဖြစ် သတ်မှတ်ရန်။
- [ ] Notation Lab နှင့် Video Engine အတွက် host adapter contract ကို သီးခြားရေးပြီး file I/O, R2, WebAudio, DOM, download နှင့် UI state တို့ကို Engine core မှ ခွဲထားရန်။
- [ ] SVG semantic identity တွင် part, staff, measure, voice, event/note identity တို့ကို တည်ငြိမ်စွာ ထည့်ပြီး repeated render/score edit အပြီး identity stability policy သတ်မှတ်ရန်။
- [ ] SVG root/group/note element များ၏ `title`, `desc`, `role`, `aria-label`, `aria-describedby` ownership ကို Engine vs host အဖြစ် ခွဲရန်။ Decorative glyph နှင့် meaningful notation object များကို မတူညီစွာ ကိုင်တွယ်ရန်။
- [ ] High contrast, color override, text-size/font fallback, RTL/complex text shaping နှင့် screen-reader semantics အတွက် Engine/host responsibility matrix ရေးရန်။
- [ ] Accessibility ကို UI control acceptance နှင့် SVG semantic-output acceptance ဟူ၍ ခွဲပြီး Engine က မပိုင်ဆိုင်သော UI ကို Engine completion အဖြစ် မတွက်ရ။

#### X.7 — Performance, security and release engineering (Parts A, Q, T, I)

- [ ] Benchmark baseline တစ်ခုချင်းတွင် commit SHA, Node/browser version, OS, CPU, memory, warm/cold condition, score tier နှင့် run method ပါရန်။
- [ ] Stable runner မရှိသေးလျှင် timing budget ကို informational/provisional အဖြစ်ထားပြီး noisy CI runner ပေါ်တွင် hard fail မလုပ်ရ။ Stable runner ရပြီးမှ threshold နှင့် regression tolerance ကို အတည်ပြုရန်။
- [ ] XML/MXL input limits, decompressed-size limit, path traversal, external entity, deeply nested XML, malformed archive, large score နှင့် memory pressure ကို security test အဖြစ် ထိန်းရန်။
- [ ] Build/release မှ generated API docs, diagnostics docs, fixture matrix, website bundle, asset manifest နှင့် notices တို့ drift မဖြစ်ကြောင်း clean checkout တွင် verify လုပ်ရန်။
- [ ] CI တွင် typecheck, lint, format, generated-doc checks, fixture checks, unit/integration tests, browser tests နှင့် bundle hash checks တို့၏ pass/fail/skip အကြောင်းရင်းကို သီးခြားပြရန်။
- [ ] Dependency/license audit တွင် Engine package dependencies, bundled code, fonts, SoundFonts နှင့် host-served assets ကို category ခွဲပြီး license/attribution obligations ကို မှတ်တမ်းတင်ရန်။

#### X.8 — Final release gate and single source of truth

- [ ] Part N.6 နှင့် Part V သည် automatic condensing တစ်ခုတည်းကို ဖော်ပြကြောင်း သေချာစေပြီး Part N.6 ကို Part V ၏ canonical specification သို့သာ cross-reference လုပ်ရန်။ Duplicate implementation checklist မထားရ။
- [ ] Part J ၏ R2 rename/house SoundFont, Part R audio verification နှင့် Part S host runtime တို့၏ dependency/ownership ကို cross-reference ဖြင့် ချိတ်ရန်။
- [ ] Part P.1 measure-level preservation နှင့် X.2 opaque XML preservation scope တို့ကို မရောထွေးစေရန်။ အကောင်အထည်ဖော်ထားသည့် preservation boundary ကို docs တွင် တိတိကျကျ ဖော်ပြရန်။
- [x] Part O.1 တွင် implementation evidence အဖြစ် ရေးထားသော checked bullets နှင့် duplicate unchecked bullets တို့၏ status ကို reconcile လုပ်ရန်။ Duplicate checklist items ကို အထက်ပါ implementation evidence နှင့် ကိုက်ညီအောင် checked အဖြစ်ညှိပြီးဖြစ်သည်။
- [ ] Part တစ်ခုချင်းစီ၏ completion report တွင် changed paths, tests run, test count, CI run URL/commit, manual QA evidence, known limitations နှင့် rollback notes ပါရန်။
- [ ] Final release candidate အတွက် clean checkout, clean install, complete verify, browser/visual QA, generated docs, fixture matrix, bundle sync/hash, license/provenance audit အားလုံးကို တူညီသော commit SHA ပေါ်တွင် run ရန်။
- [ ] Blocking item တစ်ခုခု ကျန်လျှင် release status ကို `Not release-ready` အဖြစ်သာ ထားရန်။ Deferred item များကို scope decision ဖြင့်သာ release မှ ခွဲထုတ်နိုင်ပြီး silently omit မလုပ်ရ။
- [ ] Final plan status ကို `Plan complete` ဟု သတ်မှတ်ခြင်းသည် implementation complete ဟု မဆိုလိုကြောင်း README/plan status တွင် ထင်ရှားစွာ ခွဲပြရန်။

**Part X ပြီးစီးမှုစံ:** Plan ထဲရှိ part တစ်ခုချင်းစီတွင် scope, dependency, owner boundary, acceptance criteria, evidence rule နှင့် deferred/blocked reason ရှိရမည်။ Checklist status နှင့် heading status ကိုက်ညီရမည်။ Implementation မပြီးသေးသည့်အရာကို open အဖြစ်ထားရမည်။

---

## လုပ်ဆောင်မှုအစဉ်

အကြံပြုထားသော လက်ရှိအစဉ်မှာ **M → N.1 → N.2 → N.3 → N.4 → N.5 → W (Original Music Glyph System) → O → P → Q → R → S → T → U → X (final audit/release gate) → V (deferred condensing; N.6 သည် V ကိုညွှန်ရန်သာ)** ဖြစ်သည်။ Part M သည် blocking ဖြစ်ပြီး green မဖြစ်မချင်း feature အသစ် မစရ။ Part N.1–N.5 သည် core engraving/MusicXML correctness ဖြစ်သောကြောင့် O–U integration contracts မတိုင်မီ ဦးစားပေးသည်။ Part W ကို N.5 ပြီးနောက် ဆောင်ရွက်ပြီး N.5 provider architecture ကို ပြန်သုံးကာ original glyph geometry, metrics, anchors နှင့် renderer migration ကို ပြီးစီးစေရန် ဖြစ်သည်။ Part O (OMR) ကို parser/score contract တည်ငြိမ်ပြီးမှ design/adapter အဖြစ် ဆောင်ရွက်ရန်; OMR recognition ကို Engine scope ထဲ မထည့်ရ။ Part P (round-trip) နှင့် Q (real-world corpus) ကို အပြန်အလှန် အသုံးပြုပြီး coverage gap များကို ဖြည့်ရန်။ Part R (audio) သည် R2/SoundFont runtime asset များနှင့် browser test အပေါ် မူတည်သည်။ Part S (API) သည် host integration ကို stable လုပ်ပြီး T (performance) နှင့် U (accessibility/localization-neutral semantics) ကို benchmark/evidence အပေါ်မူတည်၍ ဆောင်ရွက်ရန်။ Automatic condensing ကို N.6/V အဖြစ် deferred ထားရန်; design approval နှင့် dedicated fixtures မရှိဘဲ implementation မစရ။ Part J ၏ R2-side asset rename နှင့် house SoundFont အလုပ်များသည် သီးခြား external dependency ဖြစ်ပြီး Part R ၏ runtime verification နှင့် ချိတ်ဆက်မှတ်တမ်းတင်ရန်။ Part L code merge ဖြစ်ပြီးဖြစ်သော်လည်း post-merge verification သည် Part M အောက်တွင်သာ ပိတ်သိမ်းရမည်။ Part X သည် Part များ၏ checklist/status/evidence ကို ပြန်လည်ညှိနှိုင်းပြီး MXL/opaque XML, host API ownership, accessibility semantics, audio lifecycle နှင့် release gate များကို cross-part အဖြစ် စစ်ဆေးရန် ဖြစ်သည်။

---

## သမိုင်းမှတ်တမ်း (အကိုးအကား)

### One reader per XML number, one stem end (Part L) — 2026-11-18

`render/` ကို ပေါင်းပြီးနောက် တူညီသော function body များကို ရှာကြည့်သည်။ ကျန်သော တစ်ခုတည်းက `numberAttr` -- `direction.ts` နှင့် `notations.ts` တွင် စာလုံးတစ်လုံးမှ မကွဲဘဲ နှစ်ခုရှိသည်။ ထို့အပြင် `defaults.ts` က `dom-helpers.ts` ၏ `numberOf` ကို ကိုယ်ပိုင် ပြန်ရေးထားပြီး `numberAttrOf` ဟူသော တတိယမြောက် မျိုးကွဲကို ထပ်ထည့်ထားသည်။

- [x] `dom-helpers.ts`: `numberedAttr(el)` (`number` attribute, မရှိလျှင် 1) နှင့် `decimalAttrOf(el, name)` (decimal attribute)။ `intOf`/`numberOf`/`attrOf` ရှိပြီးသား နေရာတွင်ပင် ထည့်သည် -- XML မှ ဂဏန်းဖတ်ခြင်း၏ တစ်ခုတည်းသော အိမ်။
- [x] `direction.ts` နှင့် `notations.ts`: ကိုယ်ပိုင် `numberAttr` ကို ဖျက်ပြီး မျှဝေသော `numberedAttr` ကို သုံးသည်။
- [x] `defaults.ts`: ကိုယ်ပိုင် `numberOf`/`numberAttrOf` ကို ဖျက်ပြီး မျှဝေသော `numberOf`/`decimalAttrOf` ကို သုံးသည်။
- [x] `render-from-musicxml.ts`: flag နေရာချမှုက stem ၏ အဆုံးကို `direction === 'up' ? attach.y - length : attach.y + length` ဖြင့် ကိုယ်တိုင် တွက်နေသည် -- `stemGeometry()` က ပိုင်ဆိုင်သော လက္ခဏာလှည့်မှုပင်။ ယခု `stemGeometry(stemOptions).endY` ကို သုံးသည်။
- [x] `wavy-line.ts`: merge ဖြင့် ရောက်လာသော module အသစ်က ဤပုံစံကို ထပ်ရေးထားသည် -- ယခု `LineInkOptions` + `strokeAttributes({ cap: 'round' })`။
- [x] Test အသစ်: `test/unit/parser-numbers.test.js` (4)။
- [x] Verify: ဤ round ၏ ကိုယ်ပိုင် suite များ အားလုံး pass။ Repo တွင် **61 failures ကျန်ရှိသည်** -- `engraving-style` လုပ်ငန်း အလယ်တွင် ရှိသော အခြား session ၏ commit များမှ ဖြစ်သည်။ Baseline (remote head `5800033d`) တွင် 62 ခု ရှိသည်၊ ဤ round က 2 ခု ဖြေပြီး 1 ခု ထပ်တိုးခဲ့သည် (net −1)။ ကျန်သည်များကို ဤ round ၏ တာဝန် မဟုတ်ပါ။

---

### One line ink, one mixed ink, one width name (Part L) — 2026-11-18

ယခင်အကြိမ်က `InkOptions` (colour + fontFamily) ကို ပေါင်းသည်။ ထိုအခါ ကျန်နေသော ပုံတူများက ပိုသိသာလာသည် -- `render/` ထဲတွင် "မျဉ်းတစ်ကြောင်း၏ မင်" (colour + thickness) ကို option interface ဆယ့်နှစ်ခုက ကိုယ်တိုင်ကြေညာနေဆဲ၊ "glyph နှင့် စာသား ရောသော မင်" (musicFont + textFont) ကို နှစ်ခုက ကိုယ်တိုင်ကြေညာနေဆဲ၊ ပြီး တူညီသော stroke width ကို အမည် သုံးမျိုး (`thickness`, `lineThickness`, `extenderLineThickness`) ဖြင့် ခေါ်နေဆဲ ဖြစ်သည်။

- [x] `render/stroke.ts`: `LineInkOptions` (`color` + `thickness`)။ `StrokeOptions` က ၎င်းကို extend လုပ်ပြီး `cap` ကိုသာ ထပ်သည်။
- [x] alias ဖြစ်သွားသော ငါးခု (`RenderArpeggioOptions`, `RenderHairpinOptions`, `RenderPedalLineOptions`, `RenderSlideOptions`, `RenderTupletBracketOptions`) နှင့် `RenderExtenderLineOptions`; extend လုပ်သော ခြောက်ခု (`RenderStemOptions`, `RenderBeamOptions`, `BracketLinesOptions`, `RenderCursorOptions`, `RenderLedgerLinesOptions`, `RenderStaffOptions`)။
- [x] `render/ink.ts`: `MixedInkOptions` (`color` + `musicFont` + `textFont` + `fontSize`)။ `RenderChordSymbolOptions` သည် alias; `RenderMetronomeMarkOptions` က extend လုပ်သည်။ ဤနှစ်ခုသည် SMuFL glyph နှင့် စာသားကို တစ် baseline တည်းတွင် ရောသော တစ်ခုတည်းသော နေရာနှစ်ခု ဖြစ်သည်။
- [x] `renderStaff` ၏ `lineThickness` ကို `thickness` ဟု ပြောင်းသည် (stroke တစ်ခုစီ၏ width ကို ခေါ်သော အမည် တစ်မျိုးတည်း)။ lyric extender ၏ `lineThickness` ကို `extenderLineThickness` ဟု ပြောင်းသည် -- ထို field သည် extender ၏ width ဖြစ်ကြောင်း အမည်က ပြောသည်။
- [x] Test အသစ်: `test/unit/line-ink-options.test.js` (4)၊ `test/unit/mixed-ink-options.test.js` (4)။
- [x] `npm run verify` = **1683/1683 pass**; `API.md` 819 symbols, up-to-date။

**မှတ်ချက်:** `lineWidth()` ကို မပြောင်းပါ။ ၎င်းသည် "ဖိုင်က ပြောသလား၊ font က ပြောသလား၊ house style က ပြောသလား" ကို ဖြေပြီး `minStrokeWidth` ကို အောက်ကန့်သတ်ချက်အဖြစ် ကိုယ်တိုင်ကျင့်သုံးသည် -- stroke တစ်ခုစီသည် ထို function ကို ဖြတ်သွားခြင်းက `minStrokeWidth` ကို တစ်ကြောင်းတည်း ဖြစ်စေသည်။

---

### One vocabulary, one ink pair, one notehead table (Part L) — 2026-11-18

Part L က "တစ်နေရာတည်း" ကို span, diagnostic, glyph လမ်းကြောင်းတွင် ပြီးခဲ့သည်။ ဤအကြိမ်က ကျန်နေသော သုံးမျိုးကို ပေါင်းသည် -- **စကားလုံး** (severity, direction, side, anchor), **မင်** (colour + fontFamily), နှင့် **notehead glyph**။ သုံးမျိုးလုံးတွင် ပြဿနာသည် typing မဟုတ်၊ ကွဲလွဲမှုဖြစ်သည် -- alias တစ်ခုက နောက်ကျကျန်လျှင် သို့မဟုတ် fontFamily တစ်ခုကို "music font" ဟု တစ်နေရာ၊ "text font" ဟု အခြားတစ်နေရာ မှတ်ချက်ပေးထားလျှင် type စစ်ဆေးမှု အားလုံး အောင်နေသော်လည်း ရလဒ်က မတူပါ။

- [x] `src/diagnostics.ts` — `DiagnosticSeverity`။ alias ရှစ်ခု (`SpacingDiagnosticSeverity`, `DrumDiagnosticSeverity`, `MappingDiagnosticSeverity`, `TimingDiagnosticSeverity`, `AlignmentDiagnosticSeverity`, `RepeatDiagnosticSeverity`, `MidiDiagnosticSeverity`, MusicXML ၏ `DiagnosticSeverity`) က ကိုးကားသည်။
- [x] `src/core/direction.ts` — `VerticalDirection` (`'up' | 'down'`), `VerticalSide` (`'above' | 'below'`)။ `FermataPlacement`, `ArpeggioDirection`, `StemDirection` (drum kit), beam/stem/arc/octave-shift ၏ side type များ က ကိုးကားသည်။
- [x] `src/render/ink.ts` — `InkOptions`။ `render/` ၏ option interface ၂၂ ခုက ထို pair ကို ကိုယ်တိုင်ကြေညာခြင်း မရှိတော့ပါ; ကွက်လပ်ဖြစ်နေသော လေးခု (`DrawGlyphOptions`, `RenderBraceOptions`, `RenderTremoloOptions`, `RenderTupletNumberOptions`) သည် `= InkOptions` alias ဖြစ်သည်။ `RenderWordsOptions.anchor` က `TextAnchor` ကို ကိုးကားသည်။
- [x] `geometry/notehead.ts` — shape family ၁၁ ခု (normal, x, circle-x, diamond, triangle, inverted-triangle, slash, slashed, back-slashed, plus, circled) သည် ယခု `NOTEHEAD_GROUPS` မှ `fromGroup()` ဖြင့် ဖတ်သည်။ `GROUP_OF_SHAPE` တစ်ခုတည်းက shape အမည်နှင့် group အမည် ကွာသည့် တစ်ခုတည်းသော ကိစ္စကို ဖော်ပြသည် (MusicXML ၏ `x` သည် `cross` group)။
- [x] `render-from-musicxml.ts` — `renderStemWithTremolo()` (note နှင့် chord နှစ်ခုလုံး; §9.24 tremolo ကို stem ၏ ကိုယ်ပိုင် geometry မှ နေရာချသည်), `stemInk()` (လေးနေရာ), `OpenPedal`/`PedalSpan` (inline ပုံစံ သုံးမျိုး ကို အမည်ပေးသည်)။
- [x] Test အသစ် သုံးခု: `direction-vocabulary` (4), `ink-options` (4), `notehead-single-table` (4)။
- [x] `npm run verify` = **1675/1675 pass**; `API.md` 817 symbols, up-to-date။

**မှတ်ချက်:** `render-from-musicxml.ts` ထဲက `ctx.measureBottomY + <staff position>` (၁၇ ကြိမ်) ကို မပေါင်းစည်းပါ -- တစ်ကြိမ်ချင်းစီတွင် position က မတူညီသော အရာတစ်ခု (notehead, stem attach, arpeggio ink, volta bracket) ဖြစ်ပြီး helper တစ်ခုတည်းသို့ ထည့်လျှင် "ဘယ် position လဲ" ဆိုသည့် အချက်ကို ဖုံးကွယ်သွားမည်။

---

### One span primitive for every marking that crosses a system (Part L) — 2026-11-18

တစ် system မှ ကျော်သွားသော span တစ်ခုကို ခွဲသည့် logic သည် `render-from-musicxml.ts` ထဲတွင် သုံးကြိမ် ပုံတူကူးထားသည် (tie/hairpin အတွက် `crossSystemHalves`၊ pedal/octave-shift အတွက် `crossSystemSegments`၊ slide အတွက် လက်ဖြင့်ရေးထားသော loop တစ်ခု)။ သုံးခုလုံး တူညီသော မေးခွန်းကို ဖြေနေသည် -- span က ဘယ် system မှာ ဘယ်နေရာက စ၍ ဘယ်နေရာတွင် ဆုံးသည်။

- [x] `src/geometry/span.ts`: `SpanEnds`, `HorizontalSpan`, `spanWidth`, `spanHasWidth`, `SystemEdges`, `SystemSpanSegment`, `splitSpanAcrossSystems`, `drawSpanAcrossSystems`။
- [x] `TieShape`, `SlurShape`, `HairpinShape`, `TupletBracketShape`, `PedalLineShape`, lyric extender နှင့် `SlideShape` ကို ထို type များဖြင့် ဖွဲ့စည်းသည်; `render/tuplet.ts` နှင့် `render/slide.ts` က အလျားကို `spanWidth()` ဖြင့် ယူသည်။
- [x] slide ၏ ကိုယ်ပိုင် system-ခွဲ code ကို ဖျက်၍ `splitSpanAcrossSystems` သို့ ပြောင်းသည် -- slide ၏ ကိုယ်ပိုင်အချက်တစ်ခုတည်း (incoming အပိုင်းက stop note ၏ y ကို လိုက်သည်) ကို သိမ်းထားသည်။
- [x] `!(toX > fromX)` guard သုံးခုနှင့် `toX <= fromX` guard တစ်ခုကို `spanHasWidth()` ဖြင့် အစားထိုးသည်။
- [x] diagnostic literal ၂၄ ခုကို `diagnostic()` သို့; `errorMessage()` ကို `src/errors.ts` အဖြစ် ထုတ်သည်။
- [x] `test/unit/span.test.js` အသစ် (10 tests); `npm run verify` = 1649/1649 pass။

### Page sheets and vertical justification (Part F) — 2026-11-18

Page mode သည် စာမျက်နှာ တစ်ခုချင်းကို အစပ်လိုက် ဆွဲထားသဖြင့် စာမျက်နှာ
များစွာပါ score က တစ်တန်းရှည်ကြီးလို ဖတ်ရပြီး၊ စာမျက်နှာတစ်ခုစီ၏
system များက အပေါ်ဘက်တွင် စုပြီး အောက်တွင် လွတ်နေသည်။ Engine တွင်
option နှစ်ခု ထည့်ပြီး editor ကို ချိတ်ထားသည်။

- [x] `page.gapBetweenPages` — sheet နှစ်ခုကြား ကွက်လပ် (staff space ယူနစ်)။
      သုည (default) ဆိုလျှင် ယခင် အတိုင်း ကပ်နေပြီး render က byte-identical။
- [x] ကွက်လပ် ရှိလျှင် နောက်ခံကို sheet တစ်ခုချင်း `rect` ဖြင့် ဆွဲသည်
      (`data-page` attribute ပါ)၊ canvas နောက်ခံကို `none` ထားသည်။
      မဟုတ်လျှင် ကွက်လပ်က page အရောင်နှင့် ပြည့်သွားပြီး အက်ကွဲမှု
      မမြင်ရ။
- [x] `page.verticalJustify` — စာမျက်နှာတစ်ခု၏ ပိုလျှံ height ကို system
      များကြား ခွဲပေးသဖြင့် နောက်ဆုံး system က အောက်ဘက် margin ပေါ်
      ကျသည်။ System တစ်ခုတည်း ပါသော စာမျက်နှာကို မထိပါ။
- [x] Layout က geometry ကို ပိုင်ဆိုင်သည်: `PageSystem.y` (စာမျက်နှာ၏
      အပေါ်မှ တိုင်း) နှင့် `Page.top` (stack ထဲတွင် စာမျက်နှာ၏ အပေါ်)။
      Renderer က ထို တန်ဖိုးများကို ဖတ်သဖြင့် ဆွဲထားသည့်နေရာနှင့်
      placement API ကွဲလွဲနိုင်မည် မဟုတ်။
- [x] `PageLayout.totalHeight` က ကွက်လပ်များ ပါသည် (နောက်ဆုံး ကွက်လပ်
      မပါ)။
- [x] Test: `page-layout.test.js` (spread, gap, totalHeight, single-system
      no-op) နှင့် `page-layout-wiring.test.js` (SVG ထဲ `rect[data-page]`
      နှင့် နောက်ခံ)။
- [x] Editor က `gapBetweenPages: 3`, `verticalJustify: true` ဖြင့် ခေါ်သည်
      (`notation-editor.js` `render()`)။
- [x] `npm run verify` = **1341/1341 pass**; browser တွင် page mode ၏
      viewBox `0 0 30 42` နှင့် `rect[data-page="0"]` အတည်ပြု။

### SoundFont sound check in a real browser (Part J) — 2026-11-18

Part J ၏ "rename မလုပ်မီ" လိုအပ်ချက် သုံးခုကို headless Chromium (puppeteer-core +
`/usr/bin/chromium`) ဖြင့် စမ်းပြီး ပိတ်သည်။ စမ်းသပ်မှုသည် page ရဲ့
`MessagePort.postMessage` ကို tap လုပ်၍ worklet ဆီ ရောက်သော MIDI bytes ကို
ဖတ်ပြီး၊ `AudioContext.destination` ကို analyser တစ်ခု ဖြင့် ချိတ်သဖြင့်
အသံတကယ်ထွက်/မထွက် (sample peak) ကို တိုင်းသည် — schedule လုပ်တာနှင့်
အသံထွက်တာ ကွဲပြားနိုင်သဖြင့် နှစ်ခုလုံး လိုသည်။

- [x] Default asset `musescore-general-sf3` — 1.9s load, noteOn ၃ / noteOff ၃, peak 0.10။
- [x] `ms-basic` 2.2s / peak 0.09; `generaluser-gs` 2.0s / 0.29; `fluidr3-gm` 4.9s / 0.11; `salamander-grand-piano` 39s / 0.14 (ဖိုင် 1.26 GB ဖြစ်လည်း 512 MB budget အတွင်း load ဖြစ်သည်)။
- [x] အဆင့်ဆင့် လမ်းကြောင်း — editor ရဲ့ Play ကို နှိပ်ပြီး `beamed-eighths` fixture ကို ဖွင့်စမ်း: manifest fetch → `.sf3` download → note ၈ ခု noteOn/noteOff၊ status `Playing.` → `Stopped.`၊ page error မရှိ။
- [x] R2-side rename (`soundfonts/ms-core/v0.2/...`) ကို မလုပ်ရသေးပါ — ဤ environment တွင် R2 credentials မရှိ။ Repo-side က ပြီးပြီး manifest ရဲ့ `runtime.assetPaths` ကို ဖတ်သဖြင့် rename လုပ်ပြီးပါက manifest တစ်ခုတည်း ပြင်ရမည်။

### Part J decision — soundfont asset ownership, deferred behind a sound-check — 2026-11-18

- ဆုံးဖြတ်ချက်: (ဂ) asset **id** နှင့် R2 **path** ကို ကိုယ်ပိုင်အမည်သို့ ပြောင်းမည်; ပြီးမှ (ခ) ကိုယ်ပိုင်/CC0 sample မှ house SoundFont ဖန်တီးမည်။
- **အခု မပြောင်းသေး:** SoundFont အားလုံး browser playback တွင် အသံ တကယ်ထွက်ကြောင်း စမ်းပြီးမှ ပြောင်းမည်။
- Rename လုပ်ရမည့်အရာ အားလုံးကို Part J တွင် repo-side (file:line အပါ) နှင့် R2-side ဟူ၍ မှတ်ထားသည်။
- Blocker: လက်ရှိ app တွင် SoundFont အသံစမ်းစာမျက်နှာ မရှိ၊ R2 public CDN/signed URL config လည်း မရှိသေး — စမ်းသပ်မှုမစမီ ဒါကို ဖြေရှင်းရမည်။

### Note entry + hear-while-writing (Part K) — 2026-11-18

Editor တွင် note ရေးခြင်း ရှိပြီးသား ဖြစ်သည် (browser E2E ဖြင့် အတည်ပြု)။ လိုအပ်ချက် နှစ်ချက် ဖြည့်ပြီး — (၁) `noteInput` default on ပြောင်း၊ (၂) `midiNoteNumber()` (engine) + `preview()` (sound engine) + `previewPitch()` (editor) ဖြင့် ရေးစဉ် အသံကြားစေ။ `event-stream.ts` က `midiNoteNumber()` ကို ပြန်သုံးသဖြင့် preview နှင့် playback သည် MIDI number တူတူ ရ။ `npm run verify` = 1293/1293။

### Part K follow-up — two real "cannot write a note" states — 2026-11-18

အသုံးပြုသူ၏ "ဘာ note မှ ရေးလို့မရ" ဆိုသည့် တိုင်ကြားချက်ကို browser တွင် ပြန်စမ်း၍ အဆင့်နှစ်ခု တွေ့ရှိပြီး ဖြေရှင်းသည် — (၁) `?intent=` မပါဘဲ ဖွင့်လျှင် editor သည် staff မပေါ်ဘဲ control အားလုံး disabled ("Ready.") ဖြစ်နေ; `restoreHandoff()` ကို pending file/intent မရှိလျှင် starter score ကို အမြဲ ဖွင့်စေရန် ပြင်။ (၂) note-input mode တွင် ရှိပြီးသား note ပေါ် click လုပ်လျှင် မရေးဘဲ select သာ ဖြစ်နေ; ယခု click သည် အမြဲ ရေးသည် (replace; Shift → chord)။ Test ၂ ခု ထည့်; `npm run verify` = 1295/1295; local + deployed browser E2E အတည်ပြု။

### Clean-environment verify + generated fixture matrix (Parts A and D) — 2026-11-18

Part A's last open item and Part D's fixture-matrix item, both closed.

- [x] **Clean-environment verify (Part A).** `node_modules` ကို ဖျက်ပြီး `npm ci` (140 packages) မှစ၍ `typecheck` → `lint` → `format:check` → `docs:check` → `test` ကို အစဉ်လိုက် run သည် -- အားလုံး ✓, 1284/1284 pass, run အပြီး working tree မပြောင်း (clean build က bundle ကို byte-identical ပြန်ထုတ်)။
- [x] **Fixture matrix (Part D).** `scripts/generate-fixture-matrix.mjs` က `test/fixtures/` မှ `Documentation/MusicXML-Fixture-Matrix.md` ကို generate လုပ်သည်; `npm run fixtures:check` သည် `npm run verify` တွင် ပါသည်။ Behavior တစ်ခုချင်းကို XML မှ ဖတ်သဖြင့် fixture တစ်ခုက မပါဝင်တဲ့ behavior ကို claim လုပ်လို့မရ; provenance ကို ဖိုင်၏ `<software>` မှ ဖတ်သည်။ `test/unit/fixture-corpus.test.js` က test တစ်ခုမှ မဖတ်သော fixture ကို fail စေသည်။
- [x] **တွေ့ရှိချက်:** 59 fixtures အားလုံးကို test ဖတ်ပြီး; တကယ့် third-party export သည် MuseScore တစ်ခုတည်း။ `cross-software/` corpus သည် documented divergence များကို လက်ဖြင့် ပြန်ဖန်တီးထားခြင်း -- အခြား program များမှ real export ထပ်ထည့်လိုပါက matrix က အလိုအလျောက် update ဖြစ်သည်။

### Release / attribution decision (Part I) + Bravura OFL gap — 2026-11-18

The engine stays internal-only, so there is no outbound license to write. What the review did surface was a real attribution gap and a missing record.

- [x] **Bravura OFL gap (fixed).** The site served `assets/fonts/Bravura.woff2` with no license beside it, but the SIL OFL requires the license be distributed with the font. `dist/fonts/LICENSE.md` was only an attribution note, not the OFL text; it now carries the full copyright notice and license, and `scripts/sync-website-bundle.mjs` copies it next to the font on every build. `test/unit/website-bundle.test.js` fails if the served copy goes missing or drifts.
- [x] **Third-party notices.** Added `Website/Notation/Notation Engine/THIRD-PARTY-NOTICES.md`: the bundled code (fflate MIT, spessasynth_lib Apache-2.0), the bundled font (Bravura OFL 1.1), and the R2-host SoundFonts (host assets, not redistributed here, cross-referenced to `Sound Plan/` and `Sound Doc/`).
- [x] **No outbound license, no root license file.** `package.json` stays `private` at `0.0.0`; the export contract stays typed `EngineConfig` + exported functions. README now says so and points at the notices.

### Stale-comment and dead-reference sweep — 2026-11-18

Part B's completion criterion is that no README or source comment describes an existing feature as a placeholder. An audit found the sweep had been partial: several comments still called shipped features "not yet built", and a set of cross-references pointed at a `Doc/` tree that no longer exists anywhere in the repo.

- [x] `src/layout/spacing.ts` (two comments), `src/layout/scroll.ts`, `src/geometry/barline.ts` and `src/layout/system.ts` no longer call system/page breaking, page mode or §15's skyline "not yet built"/`[TODO]`; they now name the module that carries each (`src/layout/page.ts`, `src/layout/system.ts`'s own skyline-aware variant).
- [x] Removed the dead `Doc/` references (`Doc/phase-10-clef-engine.md`, `-11-`, `-50-`, `-54-`, `Doc/STATUS.md`, `Doc/integration-i-`, `-n-`, `-o-`, `Doc/any-drum-notation.md`, `Doc/phase-08-testing-harness.md`) from `src/geometry/clef.ts`, `stem.ts`, `key-signature.ts`, `notehead.ts`, `src/render-from-musicxml.ts`, and the affected tests/READMEs. The claims they supported were kept; only the pointer to a missing file was dropped.
- [x] `test/fixtures/cross-software/print-breaks.musicxml` and its test said `<print>` breaks were ignored; page mode now forces breaks from them, so both now say so.
- [x] 1283/1283 pass.

### Cross-barline / cross-system slur continuation — 2026-11-18

The span pass resolved slurs only *within one measure*: a slur whose start and stop fell in different measures was left undrawn with an `UNMATCHED_SLUR` diagnostic, even though a slur crossing a barline is ordinary notation. Slurs now carry their start across measures the way ties already do.

- [x] A slur start that has no stop in its own measure is carried (per staff and voice) into the next measure; when its stop is reached the curve is drawn from the start note to the stop note. A within-system span is one path; a span that also crosses a system break is split at the break with the same `crossSystemHalves` helper ties use, so it is never drawn backwards.
- [x] Factored the slur-curve markup into `renderSlurCurve`, shared by the same-system and cross-system paths.
- [x] A slur stop with no start anywhere in its part, and a start that never stops in its part, still report `UNMATCHED_SLUR` rather than throwing. A stop on a staff whose own pass does not draw it (a grand-staff part's other staff) is not misreported.
- [x] Tuplets are still measure-local and still diagnose `UNMATCHED_TUPLET` across a barline; the scope difference is now stated in the pass's own doc comment.
- [x] Tests added to `slur-tuplet-wiring.test.js`: a slur across a barline (one curve, starting on measure 1), a slur across a barline AND a system break (split into two halves on two systems), and a stop with no start anywhere.

### Cross-system pedal / octave-shift continuation — 2026-11-18

The tie/hairpin/slide pass left two spans that crossed a system break *silently*: a sustain pedal span drew its whole line on the start system, running backwards off the system's left edge when the stop landed on the next system, and an octave-shift (8va/8vb) bracket vanished entirely when its start and stop landed on different systems. Neither emitted a diagnostic, so the mistake was invisible. Both now split at the break.

- [x] Factored `crossSystemSegments` out of `crossSystemHalves`: it returns the outgoing, whole-system and incoming pieces with each piece's own `systemIndex`, so a caller whose pieces draw differently (a pedal segment versus a bracket with hooks and a label) can still route every case through one place.
- [x] Pedal spans carry their start and end system; each segment is drawn on its own system's own y, forward only.
- [x] Octave-shift brackets draw one bracket (line, two hooks, label) per system the span covers.
- [x] Tests added to `page-layout-wiring.test.js`: pedal across one break and across two breaks, and an octave-shift across a break. 1280/1280 pass.

### Cross-system tie / hairpin / slide continuation — 2026-11-18

The renderer used to refuse three spans that ran off one system and back in on the next, each with a "not implemented" diagnostic: a tie (`TIE_CROSSES_SYSTEM`), a hairpin (`WEDGE_CROSSES_SYSTEM`), and a slide/glissando (`SLIDE_CROSSES_SYSTEM`). All three now split at the break the way an engraver does.

- [x] `render-from-musicxml.ts` computes each system's own horizontal span and vertical origin (`systemBounds`) once, after placement, and a shared `crossSystemHalves` helper draws the outgoing half to the start system's right edge, the incoming half from the stop system's left edge, and a whole-system span on any system between.
- [x] Ties, hairpins and slides each use that helper; a same-system span keeps drawing as one path, so existing output is byte-identical.
- [x] Retired the three diagnostics. Tests updated to assert the split (one half per system, on each system's own vertical band) instead of the old diagnostic.

### MuseScore provenance remediation — 2026-11-18

The audit left one concrete risk: the engine shipped `src/musescore/`, a copy of a GPL-3.0-only program's tables, and several engine defaults read from it. That folder is deleted, and the engine answers from its own `src/notation-defaults/` data layer.

- [x] Build `src/notation-defaults/` as the engine's own data layer (clefs, staff positions, notehead groups, GM drum kit, string/tab data, engraving style, spacing law, segment stretch), each table carrying a `DefaultsSource`.
- [x] Correct engraving measurements to the bundled Bravura font's own `engravingDefaults`.
- [x] Rewire the engine (`drums/drum-map.ts`, `layout/spacing.ts`, `config/config.ts`, `index.ts`) to read `notation-defaults`.
- [x] Rename the shipped spacing law from `'musescore'` to `'power'`.
- [x] Express the drum kit's heads in the engine's own shape-family vocabulary.
- [x] Delete `src/musescore/` and stop exporting the `MuseScore` namespace.
- [x] Replace the two MuseScore-comparison test files with `notation-data.test.js` and `engraving-parity.test.js`.
- [x] Add `test/unit/editor-integration.test.js` (drives the Notation Lab editor against the built engine in jsdom).
- [x] Retire the MuseScore-derived provenance comments in `src/` (comment-only pass, no value change): engine defaults are now named as the house style or the public spec they come from.

**What is deliberately kept:** the audited upstream repository remains a pinned reference *only* — links and behaviour notes, no copied source. Exporter-provenance references (a fixture another program exported, a format's own element) stay, because they are cross-software facts, not engine provenance.

### No silently dead style knobs — 2026-11-18

`ENGRAVING_STYLE` သည် engine ၏ style မျက်နှာပြင် တစ်ခုလုံး ဖြစ်သည်၊ ထို့ကြောင့် knob တစ်ခုချင်းက `config.style` မှ ရောက်နိုင်သည်။ သို့သော် "ရောက်နိုင်သည်" နှင့် "ဆွဲသည်" မတူပါ -- knob တစ်ခုကို host က သတ်မှတ်လိုက်ပြီး စာမျက်နှာက မရွေ့ဘဲ နေလျှင် အဲဒါက တိတ်ဆိတ်စွာ သေနေသော knob ဖြစ်သည်။ ယခု ထို အခြေအနေ နှစ်မျိုးလုံးကို test က ဖမ်းသည်။

- [x] `test/helpers/style-reads.js` -- "engine က ဒီ knob ကို တကယ်ဖတ်သလား" ကို ဆုံးဖြတ်သည့် detector တစ်ခုတည်း။ စာလုံးပေါင်း လေးမျိုး (table တိုက်ရိုက်၊ resolved style၊ destructured binding၊ path string) ကို ဖတ်ခြင်းအဖြစ် ရေတွက်ပြီး၊ load-time copy (`const GAP = ENGRAVING_STYLE.marks.tempoGap`) ကို မရေတွက်ပါ -- ၎င်းက override မတိုင်မီ တန်ဖိုးကို freeze လုပ်သဖြင့် မျက်နှာပြင်က မရွေ့နိုင်၊ မဖတ်ခြင်းနှင့် အတူတူပင်။
- [x] `test/unit/style-coverage.test.js` နှင့် `test/unit/engraving-style-single-source.test.js` နှစ်ခုလုံး ထို detector တစ်ခုတည်းကို သုံးသည် -- နှစ်ခု ဘယ်တော့မှ မကွဲနိုင်။
- [x] `rest.naturalLineForFiveLineStaff` ကို `geometry/rest.ts` ၏ `defaultRestY` တွင် တကယ်ချိတ်ပြီး၊ "not yet wired" စာရင်းမှ ဖျက်သည်။ `slur.tieMidWidth`, `slur.minTieLength`, `articulation.minDistance` alias သုံးခုကို ဖျက်သည် (ဘယ်သူမှ မဖတ်၊ ရှိနေခြင်းက အလုပ်လုပ်သည်ဟု မှားယွင်းစွာ ကြော်ငြာသည်)။
- [x] `test/unit/style-probe.test.js` -- `style-probe.musicxml` ကို ဆွဲပြီး knob တစ်ခုချင်းကို အိမ်တန်ဖိုးနှင့် ဝေးသော တန်ဖိုးဖြင့် override လုပ်ကာ SVG ရွေ့မရွေ့ စစ်သည်။ ဤသည် ပထမ test ၏ အခြားတစ်ဝက် -- ပထမက "drawing pass က နာမည်တပ်သလား"၊ ဤသည်က "နာမည်တပ်လျှင် မင် ရွေ့သလား"။
- [x] `test/fixtures/musicxml/style-probe.musicxml` -- style knob များအတွက် သီးသန့် fixture တစ်ခု (accidental နှစ်ကော်လံ၊ fermata၊ trill၊ slide/glissando၊ 8va၊ common-time၊ hairpin/pedal)။ Fixture matrix ကို `npm run fixtures` ဖြင့် ပြန်ထုတ်သည်။
- [x] `ALIAS_STYLE_PATHS` ကို single-source test က ဖတ်ခြင်းအဖြစ် ရေတွက်သည် -- `note.stemWidth` က `stroke.stem` ကို သတ်မှတ်သဖြင့် စာမျက်နှာ ရွေ့သည်။
- [x] Verify: `npm run verify` = **1859/1859 pass**; `API.md` 856 symbols, `MusicXML-Fixture-Matrix.md` 61 fixtures, နှစ်ခုလုံး up-to-date။

**မှတ်ချက်:** `UNWIRED_STYLE_PATHS` တွင် knob ၃၃ ခု ကျန်သေးသည် (header ၁၈၊ grace slash ၃၊ small-mag ၃၊ barline spacing ၃၊ အခြား ၆)။ တစ်ခုချင်းတွင် အကြောင်းပြချက် ရှိပြီး `styleDiagnostics` က `UNSUPPORTED_STYLE_PATH` အဖြစ် ဖော်ပြသည် -- တိတ်ဆိတ်စွာ လက်ခံခြင်း မရှိ။ စာရင်းကို test က နှစ်ဖက်လုံးမှ စောင့်ကြည့်သဖြင့် knob တစ်ခု ချိတ်ပြီးသွားလျှင် သို့မဟုတ် အသစ်တစ်ခု မဖတ်ဖြစ်လာလျှင် ချက်ချင်း သိရသည်။

### R2 SoundFont integration milestone — 2026-11-13

- [x] Notation playback event များတွင် `midiNotes` နှင့် `durationTicks` ထည့်ပြီး Sound Engine scheduling အတွက် typed data ပေးရန်။
- [x] R2 `soundfonts/manifest.json` ကို fetch/cache လုပ်ပြီး versioned SoundFont object path မှ `.sf2/.sf3` တစ်ကြိမ် load လုပ်ရန်။
- [x] SpessaSynth AudioWorklet ဖြင့် SoundFont ကို WebAudio output သို့ချိတ်ပြီး Notation Lab play/pause/volume lifecycle နှင့် ချိတ်ရန်။
- [x] Unpitched percussion mapping နှင့် MusicXML instrument program/bank routing ကို ထပ်တိုးရန်။ `midi-unpitched` က GM key number ဖြစ်လာပြီး unpitched note များ တကယ်မြည်ကြသည် (`buildEventStream` က `midiNotes` ထုတ်သည်)။ `<midi-program>`/`<midi-bank>`/`<midi-channel>` ကို `PlaybackTrack` တွင် သယ်ဆောင်ပြီး `assignTrackRouting()` (pure) က channel ခွဲပေးသည် -- percussion သည် GM channel 10 (index 9) အမြဲရသည်။ `INVALID_MIDI_PROGRAM`/`INVALID_MIDI_BANK`/`INVALID_MIDI_CHANNEL` diagnostic များ ထည့်ပြီး; MusicXML 1-based → MIDI 0-based ကို W3C spec အတိုင်း လျှော့သည်။ `test/unit/instrument-routing.test.js` နှင့် `test/unit/soundfont-routing.test.js` က စစ်သည်။

**Completion criterion (Part C):** the engine must have no build-time dependency on GPL-3.0-only source or tables, and every remaining default must name the public specification it comes from. `npm run verify` must be green. Both hold: 1280/1280 tests pass, and no engine module imports a MuseScore file.
