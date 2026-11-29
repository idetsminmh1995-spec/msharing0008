# Notation Engine — နောက်ဆုံး Plan (final-engine plan)

**ပြန်လည်သုံးသပ်ရက်စွဲ:** 2026-11-18

**အခြေခံ:** လက်ရှိ `Website/Notation/Notation Engine/` codebase (TypeScript, esbuild bundle)

**အခြေအနေ:** engine သည် ကိုယ်ပိုင် data layer (`src/notation-defaults/`) နှင့် ကိုယ်ပိုင် provenance ကို သုံးပြီးဖြစ်သည်။ ဤ Plan သည် "MuseScore ကို ကျွန်ုပ်တို့၏ ကိုယ်ပိုင် Notation Engine အဖြစ် ပြောင်းခြင်း" ၏ နောက်ဆုံးအဆင့် ကျန်ရှိသော အလုပ်ကို အပိုင်း (parts) လိုက် ခွဲထားသည်။

> **မှတ်ချက် — ဤ Plan က အရေးကြီးသည်။** ယခင်က ရေးထားသော audit/remediation မှတ်တမ်းများသည် သမိုင်းအဖြစ် ဆက်တည်ရှိသည်။ သို့သော် လုပ်ဆောင်ရမည့် ဦးစားပေးအစီအစဉ်က ဤနောက်ဆုံး plan ဖြစ်သည်။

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
- Engraving style: `config.style` (`src/config/style.ts`) သည် `ENGRAVING_STYLE` ၏ deep partial ကို resolve လုပ်ပြီး `config.styleOverrides` နှင့်အတူ renderer သို့ ရောက်သည်။ Precedence: file `<line-width>` > style override > font `engravingDefaults` > house table။ (Part L)
- Data provenance: `src/notation-defaults/` ထဲက table တစ်ခုချင်းက `DefaultsSource` (`musicxml`, `smufl`, `gm1`, `drumNotation`, `houseStyle`) ဖြင့် ရင်းမြစ်ကို ဖော်ပြထားသည်။
- Bundle: esbuild IIFE၊ global `NotationEngine` / `NotationSoundFont`။ `scripts/sync-website-bundle.mjs` က bundle ကို `Website/Website/assets/` သို့ကူးသည်။
- Verify: `npm run verify` (typecheck + lint + format:check + build + API doc + fixture matrix + tests) သည် **1705/1705 pass**။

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
4. `[x]` Orchestra/ensemble fixtures ဖြင့် multi-part, multi-staff, multi-voice, transposing instruments, part names/order, vertical/system layout ကို စမ်းသပ်ပါ။ ရှိပြီးသား `cross-software-corpus` နှင့် snapshot fixtures များ အားလုံး မပြောင်းဘဲ pass ဖြစ်သည်။ Group brackets/barlines နှင့် automatic condensing ကို Part E ၏ ပြင်ပ scope အဖြစ် ချန်ထားသည် (rendered output ကို မထိပါ)။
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
### Part L — Notation object အပြည့်အစုံ နှင့် "တစ်ခုတည်းသော style" မျက်နှာပြင် (2026-11-29)

**ဘာကြောင့် ဒီအပိုင်း ရှိသလဲ။** Engine သည် MuseScore လို အလုပ်လုပ်ရမည်ဆိုလျှင်
အခြေခံနှစ်ချက် လိုသည် — (၁) MusicXML က ပြောနိုင်တဲ့ mark တစ်ခုချင်းကို
ဆွဲနိုင်ရမည် (မဟုတ်လျှင် "ဒီ score ကို ဒီ engine မဖတ်နိုင်" ဆိုတဲ့ အခြေအနေ
ကျန်နေမည်)၊ (၂) line အထူ၊ glyph အရွယ်၊ ကွက်လပ် တစ်ခုချင်းသည် **တစ်ခုတည်းသော
table** မှ လာရမည် (မဟုတ်လျှင် တစ်နေရာပြောင်းလိုက်တိုင်း ကျန်တစ်နေရာ
လိုက်မပြောင်းဘဲ "တစ်ပုံစံတည်း" မဖြစ်တော့ပါ)။ ဤအပိုင်းသည် ထို နှစ်ချက်ကို
ပိတ်သည်။

#### L.1 — `config.style`: ကိုယ်ပိုင် engraving-style မျက်နှာပြင်

- [x] `src/config/style.ts` အသစ်: `ENGRAVING_STYLE` ၏ deep-partial ဖြစ်သော `StyleConfig`,
      `resolveStyle()` (field-by-field deep merge + deep freeze), `styleFields()` /
      `isStylePath()` / `styleValueAt()` နှင့် `styleDiagnostics()`။
- [x] `EngineConfig.style` (resolved table) နှင့် `EngineConfig.styleOverrides`
      (caller တကယ်ပြောင်းခဲ့သော dotted path စာရင်း) ကို `resolveConfig()` က ထုတ်သည်။
      `config.style` မပါလျှင် table သည် `ENGRAVING_STYLE` အတိုင်း **byte-identical**။
- [x] Diagnostic သုံးမျိုး ထပ်တိုးသည် — `style.<section>` မရှိ (`UNKNOWN_CONFIG_FIELD`),
      section အတွင်း field မရှိ (`UNKNOWN_CONFIG_FIELD`), အနုတ်ဂဏန်း/မဟုတ်သော
      တန်ဖိုး (`INVALID_CONFIG_VALUE`)။ မကောင်းသော တန်ဖိုးကို **မသုံး**ဘဲ house
      တန်ဖိုးသို့ ဆုတ်သည် (အနုတ် stroke တစ်ခုကို SVG ဆီ မပို့ရ)။ throw မလုပ်ပါ။
- [x] Precedence တစ်ခုတည်း: **file ၏ `<line-width>` > style override > font ၏
      `engravingDefaults` > house table**။ ထို order ကို သိရန် `styleOverrides`
      set လိုသည် — default style တန်ဖိုးတစ်ခုက host ပေးလိုက်သော font ကို
      မကျော်ရ။ `barlineEngravingMetrics()` တွင်လည်း `styled` tier အသစ်ဖြင့်
      တူညီသော order ကို ကျင့်သည်။
- [x] `STROKE_STYLE_PATHS`: SMuFL stroke key တစ်ခုချင်းကို style path သို့ ချိတ်သော
      **တစ်ခုတည်းသော** table (18 key)။ `lineWidth()` က ထို table ကို ဖတ်သဖြင့်
      stroke အသစ်တစ်ခုကို တစ်ဖက်တည်း ထည့်၍ မရ။ `test/unit/style.test.js` က
      value တစ်ခုချင်းသည် တကယ့် style path ဖြစ်ကြောင်း စစ်သည်။
- [x] Renderer က module-load ချိန်တွင် ကူးထားသော constant များအစား
      `theme.style` ကို ဖတ်သည် — articulation/ornament/fermata ink gap, slur/tuplet gap,
      dynamic gap, tempo gap, bar-number band, volta band, accidental leading room,
      arpeggio gap/margin (နှင့် ၎င်း၏ leading room), grace-note gap, chord-symbol/
      words/rehearsal text band ၏ gap နှင့် clearance။
      (ယခင် `const MARK_INK_GAP = ENGRAVING_STYLE...` ကဲ့သို့ value များက
      `config.style` ကို မမီနိုင်ခဲ့ပါ။)
- [x] Geometry နှင့် layout ထဲပါ ကိန်းဂဏန်းများကိုပါ `ResolvedStyle` ဖြင့် ဖတ်သည် —
      `computeStemLength()` (stem `length`/`shortest`/`shorten`/`shortenFrom`),
      `arcHeightForSpan()`/`computeSlurShape()`/`computeTieShape()` (slur တံတား
      အမြင့်), `pedalMetrics()`, `octaveShiftMetrics()`။ ဤ function များသည်
      optional parameter တစ်ခုဖြင့် လက်ခံသဖြင့် တိုက်ရိုက်ခေါ်သူ (test, host) က
      မပြောင်းဘဲ အတူတူ ရနိုင်သည်။
- [x] **Layout knob နှစ်ထပ် မဖြစ်စေရန် projection**: `spacing`/`staves` ထဲတွင်
      style table နှင့် ထပ်နေသော ကိန်း ၆ ခုကို `resolveConfig()` က တစ်နေရာတည်းမှ
      ဖြန့်သည် (`measure.spacing` → `spacing.durationSlope` စသည်)။ Caller က
      knob ကို တိုက်ရိုက်ပေးလျှင် ထို knob က အနိုင်ရသည်; style နှင့် knob
      နှစ်မျိုးရေးလျှင် ရလဒ် **byte-identical** (test က စစ်သည်)။
- [x] **System header နှင့် barline spacing**: `computeSystemHeader()` နှင့်
      `headerLeadingPad()` က `style.header`/`style.barlineSpacing.barNoteDistance`
      ကို ဖတ်သည်။ Layout pass (room ကို ကာကွယ်သည့်အပိုင်း) နှင့် drawing pass
      (glyph ကို ချသည့်အပိုင်း) နှစ်ခုစလုံး **တစ်ခုတည်းသော** style table ကို
      ပေးသဖြင့် reserve နှင့် ink မကွဲနိုင်တော့ပါ။
- [x] **Augmentation dot, rest နှင့် voice offset**: `dotPlacements()` /
      `chordDotPlacements()` / `dotsAdvance()` က `note.dotNoteDistance`,
      `dotDotDistance`, `dotRestDistance` ကို ဖတ်သည်; `defaultRestY()`/`restY()`
      က `rest.wholeRestLineOffset`, `voiceRestOffset()` က `rest.multiVoiceOffset`
      နှင့် `multiVoiceTwoSpaceOffset` ကို ဖတ်သည်။ Spacing pass က ကျန်ရှိသော
      dot နေရာကိုပါ `dotsAdvance()` ဖြင့် တွက်သဖြင့် dot နှင့် နောက် note
      မထပ်တော့ပါ။
- [x] **`lineWidth()` ၏ နောက်ဆုံး အဆင့်**: mapped key တစ်ခုအတွက် fallback ကို
      ခေါ်သူ မပေးတော့ဘဲ resolved table မှ တိုက်ရိုက်ယူသည်။ ထို့ကြောင့်
      module-level `*_FALLBACK` constant ဆယ်ခုကို ဖျက်ပြီး၊ stroke တစ်ခုချင်းက
      **table → font → file** (သို့) **file → table → font** အတိုင်း တစ်နေရာတည်းမှ
      ဆုံးဖြတ်သည်။ `slideThickness` → `stroke.slide` ကို table ထဲ ထည့်သည်။
- [x] **Beam**: hook အရှည်ကို `renderBeam` ၏ `hookLength` option ဖြင့်
      `style.beam.minLength` မှ ပေးသည်; `beamSpacing`/`beamThickness` သည်
      table သို့ ဆုတ်သည်။
- [x] Test 30 ခု — table identity, deep merge, freeze, override list, stroke
      reach (staff/beam), mark gap reach, slur gap နှင့် arc height reach,
      stem length reach, pedal/octave-shift reach, header/leading-pad reach,
      dot နှင့် rest/voice reach, layout projection (နှစ်မျိုး ရေးပုံတူညီမှု အပါ),
      file-wins-over-style, နှင့် diagnostic ငါးမျိုး။

#### L.2 — Articulation အပြည့်အစုံ (MusicXML 4.0)

- [x] Type ၁၅ မျိုး: `accent` `staccato` `tenuto` `marcato` `staccatissimo` `sforzato`
      `detachedLegato` `stress` `unstress` `breathMark` `caesura` `scoop` `plop`
      `doit` `falloff`။ MusicXML ၏ fixed set အားလုံး ပါသည်; `other-articulation`
      တစ်ခုတည်းသာ diagnostic (`UNSUPPORTED_ARTICULATION`) ဖြင့် ကျန်သည်။
- [x] **Placement family သုံးမျိုး** (`ArticulationPlacement`): `noteheadSide`
      (stem နှင့် ပြောင်း), `aboveStaff` (မပြောင်း — marcato, breath, caesura),
      `besideHead` (head ၏ ဘေး — scoop/plop ဘယ်, doit/falloff ညာ)။ Renderer က
      family တစ်ခုချင်းကို switch လုပ်သဖြင့် type အသစ်တစ်ခုသည် မိမိ family ကို
      ကြေညာမှသာ ဆွဲနိုင်သည်။
- [x] SMuFL glyph တစ်ခုချင်း တကယ့် metrics ပါသည် (bBox + advance ကို bundled
      Bravura မှ စစ်ပြီး) — `articTenutoStaccato*`, `articStress*`,
      `articUnstress*`, `breathMarkComma`, `caesura`, `brassScoop`, `brassPlop`,
      `brassDoitMedium`, `brassFallSmoothMedium`။ Above/Below နှစ်မျိုးမရှိသော
      mark များကို `articulationIsSideSymmetric()` က ပြောသည်။
- [x] Test: fixture အသစ် `articulations-full.musicxml` (5 measure) နှင့်
      `test/unit/notation-marks-full.test.js` (12 test) — parse, glyph, family,
      above-staff နေရာ, head ဘေးဘယ်/ညာ, နှင့် free-form diagnostic နှစ်ခုသာ။

#### L.3 — Ornament အပြည့်အစုံ

- [x] Type ၁၀ မျိုး: `trill` `mordent` `invertedMordent` `turn` `turnInverted`
      `delayedTurn` `verticalTurn` `shake` `schleifer` `haydn`။
      `other-ornament` သာ diagnostic ဖြင့် ကျန်သည်။
- [x] **အမှားတစ်ခု ပြင်သည်:** ယခင် note က "inverted-mordent glyph မရှိ" ဟု
      ဆို၍ ထို ornament ကို မဆွဲခဲ့ပါ။ SMuFL တွင် ၎င်း၏ နာမည်မှာ
      `ornamentShortTrill` (vertical stroke မပါသော အတိုဆွဲမျဉ်း) ဖြစ်သည်။
      ယခု မှန်ကန်သော glyph ကို ဆွဲသည်၊ `mordent` နှင့် မတူ။
- [x] `ornamentXOffset()` — `delayedTurn` ကို notehead ၏ ညာ 1.6sp တွင်
      ဆွဲသည် (နောက်ကျမှ ကစားကြောင်း မြင်သာအောင်); ကျန် ornament အားလုံး 0။
- [x] Test: `delayedTurn` သည် တူညီသော note တွင် `turn` ထက် ညာဘက်၌ ရှိကြောင်း
      x/y နှစ်ခုလုံးဖြင့် စစ်သည်။

#### L.16 — Grand staff ဘယ်ဘက်အနား: brace ကို နေရာသီးသန့် ပေးခြင်း (ပြီး)

Grand staff တွင် brace ကို staff line စတင်သည့် x တည်းတွင် ဆွဲထားခဲ့သည်။
ထိုကြောင့် brace ၏ အကျယ် (Bravura `brace` advance 0.28sp) သည် staff ၏
ပထမ space ပေါ် တိုက်ရိုက် ကျပ်နေသည် — piano score တိုင်းတွင် မြင်ရသည်။

- [x] `geometry/system.ts` — `LEFT_SYMBOL_GAP` (0.15) နှင့်
      `braceLeftBand(advance)`။
- [x] brace ရှိသော system တွင်သာ band ကို ကြိုတင်ချန်သည် (measure x အားလုံး
      band ဖြင့် ရွှေ့; brace ကို system ဘယ်ဘက်အနားတွင် ဆွဲ)။
- [x] staff တစ်ခုတည်း score များ **လုံးဝ မပြောင်း** (band = 0)။
- [x] `test/unit/brace-band.test.js` (4 test): brace ၏ ညာဘက်အနား = staff ၏
      ဘယ်ဘက်အနား − gap; brace က အောက် staff ၏ အောက်ဆုံးလိုင်းတွင် anchor;
      single-staff မပြောင်း; staff နှစ်ခု ဘယ်ဘက် x တူ။
- [x] snapshot ၃ ခု (piano grand staff / page mode / crossing hands) update —
      ပြောင်းလဲမှုက x ရွှေ့ခြင်းသာ၊ y နှင့် glyph များ မပြောင်း။

#### L.17 — Tempo mark ကို သူဖော်ပြသည့် note ပေါ် ချိန်ညှိခြင်း (ပြီး)

Tempo / words / rehearsal / chord symbol များကို beat grid (tick အချိုးကျ
x) ဖြင့် နေရာချထားခဲ့သည်။ §14 spacing က note များကို မညီမျှ ခွဲဝေသည်နှင့်
mark သည် သူ့ note နှင့် ကွာဟသွားသည် (တိုင်းတာချက်: ♩ က x=6၊ note က x=11.25)။

- [x] `textXFor(tick)` က `positionsByTick` ရှိလျှင် ထို real x ကို သုံးသည်;
      event မရှိသော tick တွင်သာ grid သို့ ပြန်ကျသည်။
- [x] `test/unit/tempo-position.test.js` (2 test): ♩ ၏ x = ပထမ notehead ၏ x;
      "= 120" က ♩ ၏ ညာဘက်မှ စ။
#### L.15 — slur နှင့် tie: တစ်ပုံစံတည်း အကွေး (`ArcShape`) (ပြီး)

slur နှင့် tie သည် ဂီတသဘောအားဖြင့် မတူသော်လည်း **ဆွဲသည့်ပုံ တစ်ပုံတည်း** ဖြစ်သည်။
ကွက်လပ် ၅ ခု (`startX`, `endX`, `y`, `side`, `bulgeHeight`) ကို နေရာ ၃ ခုတွင်
သီးခြား ကြေညာထားခဲ့သည် — `TieShape`, `SlurShape`, နှင့် renderer ၏
`TaperedLensGeometry`။ ထိုကြောင့် control point ကို ၂ ဆ တွန်းသည့် ပြင်ဆင်မှုက
တစ်ခုတွင် ရောက်ပြီး အခြားတစ်ခုတွင် မရောက်ခဲ့။

- [x] `src/geometry/arc.ts` — `ArcSide`, `ArcShape`, `computeArcShape()`။
- [x] `SlurShape` / `TieShape` / `TaperedLensGeometry` သည် `ArcShape` ၏ **အမည်တူ**
      (type alias) များသာ; နာမည်များ မဖျက် — ဂီတသဘောအရ slur နှင့် tie ကွဲသည်။
- [x] အမြင့်စည်းမျဉ်းက ခေါ်သူ၏ ကိုယ်ပိုင် (`arcHeightForSpan`) — ပုံတူ၊ အမြင့်
      မတူနိုင်။
- [x] `test/unit/arc-shape.test.js` (5 test): shape တစ်ခုတည်း; field အစဉ် တူ;
      lens က path တူ; `side` ပြောင်းလျှင် ဘက်ပြောင်း။
- [x] default ပုံ မရွေ့ — snapshot အားလုံး မပြောင်း (296 suites / 1759 test)။

#### L.14 — ရှည်လျားသော အလျားမရှိသော beam: `beam.useWideBeams` (ပြီး)

L.11 ၏ စာရင်းတွင် "wide-beam convention ကို မလုပ်ရသေး" ဟု ရေးထားခဲ့သည်။ ယခု
**လုပ်ပြီး**။ စည်းမျဉ်းမှာ ရိုးရှင်းသည် — ဆွဲမည့် beam မျဉ်းတစ်ကြောင်းသည်
`beam.wideDistance` (1.0sp) ထက် **တိုလျှင်** ၎င်းအလျားအတိုင်း ဆွဲသည်၊ stem များကို
ကျော်လွန်၍ ရှည်သွားသည်။ ကျဉ်းလွန်းသော eighth နှစ်လုံးသည် "မျဉ်းတိုနှစ်ခု" မဟုတ်ဘဲ
beam တစ်ခုအဖြစ် ဖတ်နိုင်ရန် ဖြစ်သည်။

- [x] `renderBeam` သည် `wideBeams` / `wideDistance` ကို လက်ခံသည်; ခေါ်သည့်နေရာက
      `theme.style.beam.useWideBeams` / `.wideDistance` ကို ပေးပို့သည်။
- [x] ချဲ့သည့် ဘက်မှာ မိမိ anchor ဘက်သို့ ဆွဲထားသည် — `backward` hook သည်
      ဘယ်ဘက်သို့သာ၊ `forward` သည် ညာဘက်သို့သာ ရှည်သည်; မျဉ်းနှစ်ကြောင်း ကြား
      beam ဖြစ်လျှင် နှစ်ဖက်စလုံးမှ ညီတူညီမျှ ရှည်သည်။
- [x] `beam.wideDistance` နှင့် `beam.useWideBeams` ကို `UNWIRED_STYLE_PATHS` မှ
      ဖယ်ပြီး (`BEAM_WIDE_DISTANCE` ကို geometry က export လုပ်သည်)။
- [x] `test/unit/wide-beams.test.js` (6 test): house table တွင် ပိတ်ထား; ပိတ်လျှင်
      stem အတိုင်း တိတိ (4→4.6); ဖွင့်လျှင် 1.0sp (3.8→4.8); ရှိပြီးသား ကျယ်သော
      beam ကို မထိခိုက်; hook သည် အပြင်ဘက်သို့သာ ရှည်; override ကို
      `resolveStyle` က ပြန်ပေးသည်။
- [x] default သည် `false` ဖြစ်သဖြင့် **ဆွဲသည့်ပုံ မရွေ့ပါ** (snapshot အားလုံး မပြောင်း)။

#### L.13 — အစက်နှင့် accidental ကော်လံ: တိုင်းတာချက်ကို table မှ (ပြီး)

L.11 ၏ စာရင်းထဲမှ knob နှစ်ခုကို ယခု **တကယ် ဖတ်**သည်။ နှစ်ခုစလုံးသည် default
တန်ဖိုးကို ယခင်ကုဒ်ထဲက ကိန်းဂဏန်းအတိုင်း ထားသဖြင့် **ဆွဲသည့်ပုံ လုံးဝ မရွေ့ပါ**
(snapshot တစ်ခုမျှ မပြောင်း) — knob သည် ယခု တကယ် အလုပ်လုပ်သည်၊ ပြောင်းလျှင် ပြောင်းသည်။

- [x] `note.dotMag` — augmentation dot ၏ **အရွယ်**။ `renderAugmentationDots` သည်
      `size` ကို လက်ခံပြီး 1 မဟုတ်လျှင် dot တစ်ခုချင်းကို ၎င်း၏ **မှင်ဗဟို**
      (`bBox` ၏ အလယ်) ကို ဗဟိုပြု၍ ချုံ့/ချဲ့သည် — origin ကို ဗဟိုပြုလျှင်
      သေးငယ်သော dot သည် ဘယ်ဘက်/အပေါ်သို့ ရွေ့သွားမည်။ ခေါ်သည့်နေရာ ၃ ခုစလုံး
      (note, chord, rest) `theme.style.note.dotMag` ကို ပေးပို့သည်။
- [x] `note.accidentalColumnClearance` — **key အသစ်** (MuseScore တွင် ဤအမည်ရှိသည်)။
      chord တစ်ခု၏ accidental နှစ်ခုသည် ကော်လံတစ်ခုတည်း မျှဝေရန် ဒေါင်လိုက်
      မည်မျှ ကွာရမည်ကို `assignAccidentalColumns(positions, clearance)` က
      ယခု လက်ခံသည် (default `DEFAULT_ACCIDENTAL_COLUMN_CLEARANCE = 2.5`၊
      table ၏ တန်ဖိုးနှင့် တူကြောင်း test က စစ်သည်)။ 2.5sp သည် "second တစ်ခု" ၏
      မှင်အတိုင်းအတာ ဖြစ်သဖြင့် stacked second သည် အမြဲ ကော်လံနှစ်ခု ကွဲသည်။
- [x] `test/unit/augmentation-dot-size.test.js` (4 test) — full size တွင် wrapper
      မပါ; default = table; 0.5 တွင် dot တစ်ခုချင်း scale ဖြစ်ပြီး **မှင်ဗဟို** ကို
      ဗဟိုပြု; x များ မရွေ့။
- [x] `test/unit/accidental-column-clearance.test.js` (5 test) — default တွင် second
      ကွဲသည်; ကျဉ်းလျှင် မျှဝေသည်; ကျယ်လျှင် ကွဲသည်; ရလဒ်သည် ခေါ်သူ၏ အစီအစဉ်
      အတိုင်း ပြန်လာ; default argument နှင့် table တူသည်။
- [x] L.11 ၏ စာရင်းမှ `note.dotMag` ကို ဖယ်ပြီး (`note.accidentalColumnClearance`
      သည် ဖတ်သူရှိသော key အသစ် ဖြစ်သဖြင့် စာရင်းထဲ မပါ)။

#### L.12 — slur နှင့် tie: ဆွဲသည့် ပုံစံ တစ်ခုတည်း (ပြီး)

`renderTie` နှင့် `renderSlur` သည် **တစ်ထပ်တည်း** ကုဒ်နှစ်ခု ဖြစ်ခဲ့သည် — quadratic
Bezier နှစ်ကြောင်း၊ endpoint နှစ်ခုတည်း၊ offset ကို နှစ်ဆတိုးသည့် အတိုင်းအတာ
အတူတူ။ တစ်ခုကို ပြင်လျှင် ကျန်တစ်ခုကို လွတ်နိုင်သည်။ ယခု ပုံစံသည်
`renderTaperedLens` (`src/render/tapered-lens.ts`) တစ်ခုတည်း; `renderTie`/`renderSlur`
သည် ၎င်းထံ geometry ကို ပေးပို့သည့် **အမည်နှစ်ခု** အဖြစ်သာ ကျန်သည် (public API
မပြောင်း၊ နှစ်ခုစလုံး ဆက်လက် export ဖြစ်သည်၊ ကွဲပြားချက်မှာ မည်သည့် font
metric က အထူကို ပေးသည်သာ)။

- [x] `renderTaperedLens(geometry, { color, midpointThickness })` — control point
      ကို နှစ်ဆတိုးသည့် အကြောင်းရင်း (quadratic သည် control ၏ ထက်ဝက်ကိုသာ မီသည်)
      ကို ဤနေရာတစ်ခုတည်းတွင် ရှင်းပြထားသည်။
- [x] `test/unit/tapered-lens.test.js` (4 test): shape တူလျှင် tie နှင့် slur သည်
      **ပုံတူ path** ထုတ်သည်; `side` အတိုင်း ဘက်မှန်သည်; ကွေးသည် ကြေညာထားသည့်
      အမြင့်ကို **တကယ်မီသည်** (`y ± 2·(bulge ∓ half)`); အထူ တိုးလျှင် လင်စ်
      ကျယ်လာပြီး အမြင့်ထိပ် မရွေ့။ Snapshot တစ်ခုမျှ မပြောင်း (ဆွဲသည့်ပုံ မရွေ့)။

#### L.12.1 — PR #39 (branch `feat/guitar-video-adapter`) ကို ဤနေရာတွင် ဖြေရှင်းသည်

ထို branch သည် ၂၀၂၆-၁၁-၂၉ နံနက်တွင် `91f9ad6` မှ ခွဲထွက်ပြီး commit ၁၂ ခု၊
ဖိုင် ၉၀ ဖြင့် "အားလုံး တစ်ပုံစံတည်း" ကို ရှေ့ဆက် လုပ်ခဲ့သည်။ `main` သည်
ထို့နောက် L.10/L.11 (#42, #45) ဖြင့် **တူညီသော ပြဿနာကို အခြားလမ်းဖြင့်**
ဖြေခဲ့သည်၊ ထို့ကြောင့် တိုက်ရိုက် merge လုပ်လျှင် အောက်ပါ အလုပ်များ ပြန်ပျက်မည်:

| #39 ၏ အဆိုပြုချက် | `main` တွင် ယခု ဖြစ်နေသည့်အတိုင်း | ဆုံးဖြတ်ချက် |
| --- | --- | --- |
| `graceNoteMag` ကို ဖျက်ပြီး "Bravura က grace glyph ကို အရွယ်ချပြီးသား" ဟု ဆို | L.10 တွင် grace ကို 0.7 ဖြင့် ဆွဲသည် (MuseScore နှင့် တူ)၊ `note.graceNoteMag` ကို ဖတ်သည် | **L.10 က အနိုင်ရ** — ဖျက်လျှင် အလုပ်ပြီးသား code ပျက်မည် |
| ဖတ်သူမရှိသော knob များကို **ဖျက်ခြင်း** (`dotMag`, `smallNoteMag`, `smallStaffMag`, `smallClefMag`, `maxSystemDistance`, `staff.brace/bracket*`) | L.11 တွင် စာရင်းပြုပြီး `UNSUPPORTED_STYLE_PATH` ဖြင့် **အသိပေး**သည် | **L.11 က အနိုင်ရ** — host ကို တိတ်ဆိတ်စွာ မဖျက်ပါ |
| `stroke.*` echo များကို ဖျက်၍ `staff.lineWidth` ကို တိုက်ရိုက်ဖတ် | `stroke.*` ကို `STROKE_STYLE_PATHS` က ဖတ်နေသည် (ဖျက်လျှင် stroke section သည် ဖတ်သူမရှိ ဖြစ်မည်) | **မလုပ်ရ** — section တစ်ခုလုံး သေမည် |
| `renderTaperedLens` (slur/tie တစ်ပုံစံ) | **port လုပ်ပြီး** (L.12) | ယူသည် |
| `staff.partDistance`, `note.accidentalColumnClearance` — key အသစ် | `main` တွင် မရှိ | နောက် pass တွင် ထည့်ရန် (ဆွဲသည့်နေရာ ပါ တစ်ခါတည်း) |
| mark offset များကို style table ထဲ ရွှေ့ခြင်း | တစ်စိတ်တစ်ပိုင်း — `main` တွင် `render/mark.ts` ရှိပြီး၊ ကိန်းဂဏန်း အချို့ ကျန်နေသည် | နောက် pass |
| tuplet/volta/octave အတွက် bracket ပုံစံ တစ်ခု | `renderBracket` သည် `render/system.ts` တွင်သာ | နောက် pass |
| "mid-system clef/key/time reservation ကို `header` advance နှင့် ချိတ်သည့် test" | `header.*` knob ၁၄ ခုကို မဖတ်ရသေး (L.11 စာရင်း) | နောက် pass (၎င်း knob များကို အရင် wire ရမည်) |
| `engraving-style-single-source` test ("key publish ဖြစ်ပြီး ဖတ်သူမရှိ" ဆိုလျှင် ကျ) | **ပိုမိုတိကျသော** test ရှိပြီး — `test/unit/style-coverage.test.js` (နှစ်ဖက်စုံ တိုက်စစ် + အကြောင်းရင်း လိုအပ်) | L.11 က ဖုံးပြီး |

branch ကို **မဖျက်**ပါ — `origin/feat/guitar-video-adapter` (`61e1bd4`) အတိုင်း
ကျန်ရှိသည်၊ အထက်ပါ "နောက် pass" များအတွက် ရည်ညွှန်း ကုဒ်အဖြစ် သိမ်းထားသည်။
PR #39 ကို ဤဆုံးဖြတ်ချက်ဖြင့် ပိတ်သည်။

#### L.11 — style knob တစ်ခုမျှ တိတ်ဆိတ်စွာ အလုပ်မလုပ်ခြင်း မရှိရ (ပြီး)

`ENGRAVING_STYLE` သည် engine ၏ **style မျက်နှာပြင် တစ်ခုလုံး** ဖြစ်ပြီး
`config.style` သည် ၎င်း၏ deep partial ဖြစ်သဖြင့် knob တိုင်းကို host က
set နိုင်သည် (ဒါက ရည်ရွယ်ချက်အတိုင်း)။ ပြဿနာမှာ ဖတ်သူမရှိသော knob သည်
မရှိသည်ထက် ပိုဆိုးသည် — host ၏ တန်ဖိုးကို လက်ခံပြီး ပုံကို အတူတူပဲ ဆွဲသည်။
ဤ engine တွင် ၄၁ knob ကို ဘယ်သူမှ မဖတ်ခဲ့ပါ။

- [x] `UNWIRED_STYLE_PATHS` (`src/config/style.ts`) — knob တစ်ခုချင်းစီအတွက်
      **အကြောင်းရင်း** နှင့်တကွ: `superseded by stroke.stem` (တိုင်းတာချက်တူကို
      အခြား path က ဖတ်နေသည်) သို့မဟုတ် `not yet wired` (တကယ့် နံပါတ်၊
      ဆွဲသည့်နေရာ မရှိသေး)။
- [x] `styleDiagnostics()` က ထို path များကို set လုပ်လျှင်
      `UNSUPPORTED_STYLE_PATH` (warning) ထုတ်သည်၊ message ထဲ အကြောင်းရင်း ပါသည်။
      တန်ဖိုးကို **ဆက်လက် resolve လုပ်ပေး**သည် (ဖတ်ပြန်လို့ရသည်) — တိတ်ဆိတ်စွာ
      ပစ်မချပါ။ `ConfigDiagnostic.code` union တွင် code အသစ် ထည့်ထားသည်။
- [x] `test/unit/style-coverage.test.js` (10 test) — စာရင်းကို **နှစ်ဖက်စလုံးမှ**
      တိတိကျကျ ထိန်းသည်: table ထဲက မဖတ်ရသေးသော knob တိုင်း စာရင်းထဲ ပါရမည်;
      စာရင်းထဲက knob တိုင်း **အမှန်တကယ်** မဖတ်ရသေးရမည် (wired ဖြစ်သွားလျှင်
      စာရင်းမှ ဖယ်ရမည်)။
- [x] "ဖတ်သည်" ဟူသော တိုင်းတာချက်: `src/**/*.ts` (table နှင့် `config/style.ts`
      မှလွဲ၍) တွင် knob ၏ leaf အမည် ပါဝင်ခြင်း။ **ခြွင်းချက်**: table တန်ဖိုးကို
      module constant ထဲ **ကူးထည့်သည့်** လိုင်း (`export const USE_WIDE_BEAMS =
      ENGRAVING_STYLE.beam.useWideBeams;`) ကို ဖတ်သူ မဟုတ်ဟု သတ်မှတ်သည် —
      ထို ကူးထည့်ချက်သည် load ချိန်တွင် အေးခဲသဖြင့် host override မမီပါ။
      (ဤအချက်က `beam.useWideBeams` ကဲ့သို့ ယခင် လွတ်နေသော knob ကို ဖော်ထုတ်သည်။)
- [x] ရှိပြီးသား test တစ်ခု ချိန်ညှိသည်: `beam.useWideBeams: 1` သည် ယခု
      **နှစ်ခု** ညည်းသည် (boolean မဟုတ်ခြင်း + မဖတ်ရသေးခြင်း)၊ နှစ်ခုစလုံး မှန်သည်။

#### L.10 — သေးငယ်သော note (grace/cue): အရွယ်ကို style table တစ်ခုတည်းမှ (ပြီး)

MuseScore သည် grace note ကို ပုံမှန် note ထက် သေးအောင် ဆွဲသည် (ဖိုင်၏
`<note-size type="grace">`၊ မရှိလျှင် 0.7)။ ဤ engine တွင် `note.graceNoteMag`
သည် style table ထဲ ရှိပြီးသားဖြစ်သော်လည်း **ဘယ်နေရာမှ မဖတ်**ခဲ့ပါ —
grace note သည် အရွယ်အပြည့် ဆွဲနေခဲ့သည်။ Cue note ကမူ ဆွဲခဲ့သည်၊ သို့သော်
အရွယ်ကို **module-load ချိန်တွင် ကူးထားသော constant** (`DEFAULT_CUE_NOTE_SCALE`)
မှ ယူသဖြင့် `config.style.note.cueNoteMag` override က မမီခဲ့ပါ။ နှစ်ခုစလုံးကို
တစ်လမ်းတည်း (style table) မှ ဖတ်အောင် ပေါင်းသည်။

- [x] `reducedNoteScale(kind, fileDefaults, style)` — တစ်ခုတည်းသော ဆုံးဖြတ်ချက်:
      ဖိုင်၏ `<note-size type="cue|grace">` > `style.note.cueNoteMag`/`graceNoteMag`။
      တန်ဖိုးကို 0.1–1 အကြား ချပ်သည် (ဖိုင်က 0 သို့မဟုတ် 300% ဆိုလျှင် မပျက်ရ)။
- [x] `cueScaleForEvent()` က `reducedNoteScale('cue', …)` ကို ဖြတ်ခေါ်သည် —
      `DEFAULT_CUE_NOTE_SCALE` constant ဖျက်ပြီး။ Layout pass (attack width) နှင့်
      draw pass နှစ်ခုစလုံး **တူညီသော** scale ကို ရသည်။
- [x] Grace note: ဆွဲသည့်နေရာတွင် `scaleAbout(svg, x, graceY, graceScale)` ဖြင့်
      precomposed glyph နှင့် ၎င်း၏ accidental ကို **notehead ကို ဗဟိုပြု၍**
      ချုံ့သည် — note သည် ကိုယ့်လိုင်းပေါ် တိတိကျကျ ကျန်သည်၊ ink သာ သေးသည်။
- [x] `graceNoteStep(graceScale, style)` — grace run အတွက် ချန်ထားသော နေရာသည်လည်း
      scale နှင့်အတူ ကျသည် (`GRACE_NOTE_INK_WIDTH * graceScale + graceNoteGap`)။
      မဟုတ်လျှင် glyph သေးသွားပြီး ကွက်လပ်က ကြီးနေမည်။
      `computeMeasureLayout` (run width, header leading) နှင့်
      `applyGraceRunOffsets` နှစ်ခုစလုံး ထို တန်ဖိုးကို သုံးသည်။
- [x] Test (`test/unit/grace-note-size.test.js`, 8 test): default 0.7;
      `config.style.note.graceNoteMag` ရောက်ခြင်း; ဖိုင်၏ `<note-size>` က
      အနိုင်ရခြင်း; run spacing ကျခြင်း; anchor (x/y မပြောင်း); cue ၏
      `cueNoteMag` override ရောက်ခြင်း (frozen constant မရှိတော့); ဖိုင်၏ cue
      size; grace/cue မပါသော score တွင် scale တစ်ခုမျှ မထွက်ခြင်း။
- [x] Snapshot: `render-from-musicxml-v2-elements` တွင် grace နှစ်ခုပါသဖြင့်
      ပြောင်းသည် (scale(0.7) wrapper + နောက်ကွက်များ ~0.42sp ဘယ်သို့) —
      `UPDATE_SNAPSHOTS=1` ဖြင့် အတည်ပြု ပြန်ရေးသည်၊ အခြား snapshot မပြောင်း။

#### L.9 — §16.3 `<system-distance>` / `<top-system-distance>`: page အတွင်း လျှောက်လမ်း (ပြီး)

MuseScore က page mode တွင် system တစ်ခုနှင့်တစ်ခု ဘယ်လောက်ကွာသည်ကို ဖိုင်
ကိုယ်တိုင် ပြောနိုင်သည် (`<print><system-layout>` ထဲ)။ Engine က ထို နှစ်ခုကို
parse လုပ်ပြီး **မသုံး**ခဲ့ပါ — ဒါကြောင့် file က 20sp ကွာဟနေသည်ဟု ဆိုလျှင်လည်း
engine သည် ကိုယ့် pitch (16sp) အတိုင်း ဆွဲသည်။ ယခု ဖိုင်၏ ကိန်းဂဏန်းကို
**အောက်ခြေ (floor)** အဖြစ် လိုက်နာသည်။

- [x] `src/layout/page.ts`: `computePageLayout()` တွင် optional ပဉ္စမ parameter
      `PageVerticalSpacing` ထပ်တိုးသည် — `systemDistance`, `topSystemDistance`,
      `firstStaffInset`။ Parameter မပါလျှင် ယခင် output **byte-identical**
      (pitch = `systemHeight`, first inset = 0)။
- [x] `system-distance` ကို top-to-top pitch အဖြစ် ဖတ်သည် (MusicXML အနက်အတိုင်း)။
      `pitch = max(systemHeight, systemDistance)` — staff stack ထက် ငယ်သော
      pitch တစ်ခုက system နှစ်ခုကို ထပ်စေမည် ဖြစ်သောကြောင့် ငယ်သည်ကို မယူပါ။
- [x] `top-system-distance` ကို **page ၏ အပေါ်အနား**မှ ပထမ system ၏ **အပေါ်
      staff မျဉ်း** အထိ အတိုင်းအတာအဖြစ် ဖတ်သည်။ ထို မျဉ်းသည်
      `page top + topSystemDistance` တိတိကျကျ တည်ရှိသည် (margin က
      အောက်ခြေ; page ၏ margin က ပိုကြီးလျှင် margin ကို ယူသည်)။
      `firstStaffInset` သည် system box ၏ အပေါ်မှ staff မျဉ်းအထိ အကွာအဝေး
      ဖြစ်ပြီး renderer က `staffBottomY - topStaffHeight` အတိုင်း ပေးသည် —
      ဆွဲသည့်နေရာနှင့် တွက်သည့်နေရာ တစ်ခုတည်း ဖြစ်သည်။
- [x] Page တစ်ခုစီသည် ကိုယ့် system အားလုံးကို မဆံ့လျှင် ကြီးထွားသည် (ယခင်
      အပြုအမူအတိုင်း); ထို ကြီးထွားမှုတွင် pitch နှင့် first inset ပါ ပါဝင်သည်။
- [x] `<top-system-distance>` သည် **ပထမ sheet** ၏ အပေါ်အနားသာ ဖြစ်သည် —
      ဒုတိယ sheet မှစ၍ page ၏ margin မှ စသည် (`pageIndex === 0` စစ်ဆေး)။
- [x] Vertical justification (`config.page.verticalJustify`) သည် ထို pitch ကို
      **အစားထိုးသည် မဟုတ်**၊ ထိုအပေါ်မှ ကွက်လပ်ကို ညီတူ ဖြန့်သည်
      (gaps များ ညီနေဆဲ)။
- [x] Renderer (`render-from-musicxml.ts`): `prints` အားလုံးမှ တန်ဖိုးကို
      **အကြီးဆုံး**အဖြစ် ယူသည် (system သည် score-wide ဖြစ်၍ အကြီးဆုံး
      တောင်းဆိုမှုသာ အားလုံးကို ဖြည့်နိုင်သည်) — `staff-distance` နှင့်
      တူညီသော မူဝါဒ။
- [x] Test (`test/unit/page-vertical-spacing.test.js`, 11 test): parameter မပါသော
      layout သည် ယခင် pitch အတိုင်း; stated pitch ကို ယူခြင်း; ငယ်သော pitch ကို
      ငြင်းခြင်း; pitch ကြီးလျှင် page တစ်ခုတွင် system နည်းသွားခြင်း;
      top-system-distance ကို page အပေါ်အနားမှ တိုင်းခြင်း; margin ဖုံးလွှမ်းသော
      တန်ဖိုး မပြောင်းခြင်း; page ကြီးထွားခြင်း; vertical justification နှင့်
      တွဲဖက်ခြင်း; render wiring (fixture `musescore-grand-staff` ၏ 17sp သည်
      ပထမ staff မျဉ်းကို y=17 တွင် တိတိကျကျ ထားသည်)။
- [x] `test/unit/page-layout-wiring.test.js`: "every page is exactly 42 tall"
      ဆိုသော စစ်ဆေးချက်ကို ဖိုင်၏ ကိုယ်ပိုင် top distance လိုက်နာခြင်းနှင့်
      ကိုက်ညီအောင် ပြောင်းသည် (ink သည် canvas အတွင်း ရှိသည် + sheet တစ်ခုစီ
      42 ထက် မငယ်)။

ကျန် (မလုပ်ရသေး): `<system-left-margin>`/`<system-right-margin>` ကို ဖတ်သည်
သို့သော် မသုံးသေး — ထို ကိန်းဂဏန်းများသည် ဖိုင်၏ ကိုယ်ပိုင် page အကျယ်အတွက်
တိုင်းထားခြင်း ဖြစ်ပြီး ဤ engine ၏ 30-unit sheet တွင် တိုက်ရိုက်သုံးလျှင်
system ကို page ပြင်ပ ရောက်စေသည်။ ဤ ကို ဖိုင်၏ page အကျယ်နှင့် ကိုက်ညီသော
အခါမှ သုံးမည့် နည်းလမ်းကို နောက် pass တွင် ဆုံးဖြတ်ရန် ကျန်သည်။

#### L.8 — §9.20 `<ornaments><accidental-mark>` (ပြီး)

Trill တစ်ခုကို sharp နှင့် ကစားရသည်၊ turn တစ်ခုကို natural နှင့် —
MusicXML က ထို accidental ကို `<ornaments><accidental-mark>` ဖြင့်
ရေးသည်။ Engine က အရင် parse loop ထဲတွင် ထို element ကို "ornament
မဟုတ်" ဆိုပြီး ကျော်ခဲ့သည် (diagnostic လည်း မထုတ်)၊ ဒါကြောင့် file ရဲ့
အသံညွှန်ကြားချက် တစ်ခုလုံး ပျောက်နေခဲ့သည်။

- [x] **Model** (`core/note.ts`): `OrnamentAccidental { glyphName, placement }`
      နှင့် `Note.ornamentAccidentals?`။ MusicXML တန်ဖိုး မဟုတ်ဘဲ **glyph
      နာမည်** ကို သိမ်းသည် — file က တန်ဖိုး (`sharp`) ဖြစ်စေ SMuFL glyph
      (`smufl="accidentalDoubleFlat"`) ဖြစ်စေ ပေးနိုင်တာမို့ နှစ်မျိုးလုံး
      တစ်နေရာတည်း ပြိုးပြီး renderer က case တစ်ခုတည်း ကိုင်တွယ်သည်။
- [x] **Parser** (`parser/musicxml/notations.ts`): `musicXmlAccidentalGlyphName()`
      နှင့် `isKnownAccidentalGlyphName()` ကို ပြန်သုံးသည် (accidental
      အတွက် ရှိပြီးသား စကားလုံးအတွဲ)။ `placement` မပါလျှင် `above`
      (MusicXML default)။ မသိတန်ဖိုးအတွက် `UNSUPPORTED_ORNAMENT_ACCIDENTAL`။
- [x] **Render** (`render-from-musicxml.ts`): accidental ကို ornament ၏
      **ညာဘက်** တွင် ဆွဲသည် ("trill, sharpened" ဟု ဘယ်မှ ညာ ဖတ်သည်);
      `above` ဆိုလျှင် ornament ink ၏ အပေါ်၊ `below` ဆိုလျှင် အောက်။
      တိုင်းတာမှုကို origin မဟုတ်ဘဲ **ink** ဖြင့် လုပ်သည် (trill ၏ ink က
      origin ထက် ကျယ်သည်)။
- [x] **Style**: `ornament.accidentalScale` (0.67) နှင့်
      `ornament.accidentalGap` (0.2) — glyph အရွယ်နှင့် အကွာအဝေး နှစ်ခုလုံး
      ထို တန်ဖိုးတစ်ခုတည်းကို သုံးသည် (`renderMark({ scale })` ကို အသစ်
      ထည့်သည်၊ `font-size = 4 × scale`)။
- [x] **Writer** (`parser/musicxml/write.ts`): `<accidental-mark>` ကို
      `<ornaments>` ထဲ ပြန်ရေးသည်၊ `<accidental>` နည်းတူ "တန်ဖိုးက glyph ကို
      ဆွဲနိုင်လျှင် `smufl` hint မလို" စည်းမျဉ်းဖြင့်။
- [x] **Test** (`test/unit/ornament-accidental.test.js`, 8 test): parse + placement
      default၊ `smufl` ဦးစားပေး၊ accidental နှစ်ခု၊ မသိတန်ဖိုး diagnostic၊
      ornament ၏ ညာဘက်/အပေါ်/အောက် နေရာ + scale (နှစ်ခုလုံး style မှ)၊
      accidental-mark မပါလျှင် glyph မထွက်/roundtrip မပြောင်း၊ writer
      roundtrip။

#### L.7 — §9.7 `<bar-style>` အားလုံး: heavy, dotted, tick, short, none (ပြီး)

MusicXML တွင် bar style ၁၁ မျိုး ရှိသည်။ ဤ engine က အရင်က ၄ မျိုးသာ
(`regular`, `light-light`, `light-heavy`, `dashed`) ဆွဲပြီး ကျန်တာအားလုံးကို
တိတ်တဆိတ် single line အဖြစ် ပြောင်းပစ်ခဲ့သည် — file ရဲ့ ညွှန်ကြားချက်ကို
နားမထောင်ဘဲ။ ယခု ၁၁ မျိုးလုံး။

- [x] **Geometry** (`geometry/barline.ts`): `BarlineType` တွင် `heavy`,
      `heavyHeavy`, `heavyLight`, `dotted`, `tick`, `short`, `none` ထည့်သည်။
      `heavy` = thick stroke တစ်ခု; `heavyHeavy` = thick နှစ်ခု; `heavyLight` =
      thick ပြီး thin (`final` ရဲ့ မှန်ပြောင်း); `dotted` = `dashed` ပဲ dash ကို
      stroke အထူအထိ ချုံ့သည် (စတုရန်းအစက်); `tick` = stroke အမျိုးအစားအသစ်
      `tick` (အပေါ်လိုင်းမှ အောက်သို့ `tickLength`); `none` = stroke မရှိ၊
      width ၀ (header ကလည်း နေရာ မပေးတော့)။
- [x] **Style**: `barline.tickLength` (1.0 sp) — `styled('barline.tickLength')`
      အဖြစ် host override လုပ်နိုင်သည်။ Dotted သည် `stroke.gapLength` ကို
      ပြန်သုံးသည်၊ ဒါကြောင့် dash နှင့် dot တို့ တစ်နေရာတည်းက လာသည်။
- [x] **Render** (`render/barline.ts`): `tick` stroke ကို staff ၏ ထိပ်လိုင်းမှ
      အောက်သို့ ဆွဲသည် (အခြား stroke အားလုံး အောက်ခြေမှ အပေါ်သို့ ဆွဲသလို
      မဟုတ်)။
- [x] **Renderer** (`render-from-musicxml.ts`): `mapBarline()` က ၁၁ မျိုးလုံးကို
      တိုက်ရိုက် ဖတ်သည် (repeat က style ကို ဦးစားပေးဆဲ); `short` သည်
      multi-staff part တွင် ပထမ staff တစ်ခုတည်းကိုသာ ဖုံးသည် (brace group
      ဖြစ်နေလည်း); `none` ဆိုလျှင် barline ကို လုံးဝ မဆွဲ။
- [x] **Parser** (`parser/musicxml/parse.ts`): မသိသော `<bar-style>` အတွက်
      `UNSUPPORTED_BAR_STYLE` diagnostic (raw text ကို မဖျက်ဘဲ သိမ်း၊ writer
      က ပြန်ရေးနိုင်ဆဲ)။ `KNOWN_BAR_STYLES` set တစ်ခုတည်းက diagnostic နှင့်
      mapping နှစ်ခုလုံးအတွက် အမှန်တရား။
- [x] **Test** (`test/unit/barline-styles.test.js`, 12 test): stroke အထူ/အကွာအဝေး၊
      dotted vs dashed dash length၊ `tick` length (default + override)၊
      `none` (stroke မရှိ၊ နေရာမယူ)၊ စာမျက်နှာပေါ်တွင် style တစ်ခုစီ၏ ပုံသဏ္ဌာန်၊
      `short` သည် ပထမ staff တစ်ခုတည်း၊ မသိ style diagnostic၊ roundtrip ၇ မျိုး၊
      ဘယ်ဘက် barline ပိုထူလျှင် clef ပိုရွေ့ခြေ။

#### L.6 — §10.4 `<part-group>`: bracket, brace, group barline (ပြီး)

MuseScore သည် orchestra score တွင် part များကို အုပ်စုဖွဲ့၍ ဘယ်ဘက်
အစွန်းတွင် bracket/brace ဆွဲသည်၊ `group-barline` ရှိလျှင် barline သည်
အုပ်စုတစ်ခုလုံးကို ဖြတ်သည်။ ယခု ဤ engine တွင်လည်း ထိုသို့။

- [x] **Model** (`core/score.ts`): `PartGroup` (`number`, `symbol?`, `barline`,
      `name?`, `firstPartIndex`, `lastPartIndex`) နှင့် `Score.partGroups?`။
      Member များကို INDEX ဖြင့် သိမ်းသည် — downstream နှင့် writer နှစ်ခုလုံး
      MusicXML ၏ `number` စာအုပ်ကို မသိဘဲ အလုပ်လုပ်နိုင်ရန်။
      `symbol` မပါခြင်း = `<group-symbol>none</group-symbol>` (barline သာ)။
- [x] **Parser** (`parser/musicxml/parse.ts`): `<part-list>` ကို အစဉ်လိုက်
      ဖတ်သည် (filter မလုပ်ဘဲ) — group တစ်ခု၏ member များသည် start နှင့်
      stop ကြားရှိ `<score-part>` များ ဖြစ်သည်၊ ထို့ကြောင့် nested group
      များ အလိုအလျောက် မှန်သည်။ `bracket`/`square`/`bracket-square`/`brace`/
      `line`/`none` ကို ခွဲဖတ်သည်၊ မသိသော symbol → 
      `UNSUPPORTED_PART_GROUP_SYMBOL`; stop မရှိ → `UNMATCHED_PART_GROUP_STOP`;
      stop မပါဘဲ ကျန် → `UNCLOSED_PART_GROUP`; အခြား type →
      `UNSUPPORTED_PART_GROUP_TYPE`။
- [x] **Writer** (`parser/musicxml/write.ts`): `<score-part>` များကို group
      start/stop ဖြင့် ခြုံပြန်ရေးသည် (အပြင်ဘက် group အရင်ဖွင့်၊ နောက်ဆုံး
      ပိတ်)။ `<group-name>`, `<group-symbol>`, `<group-barline>` အားလုံး
      ပြန်ရေးသည် — parse→write→parse roundtrip test ရှိ။
- [x] **Geometry** (`geometry/system.ts`): `computeBracketShape(topY, bottomY,
      x, style, withHooks)` — spine + hook နှစ်ခု; `line` group အတွက်
      `hook: 0`။ Span မ positive လျှင် ငြင်းသည်။ `groupBarlineEnd(groups,
      partIndex)` — ထို part ၏ barline သည် အောက်ရှိ မည်သည့် member အထိ
      ရောက်ရမည်ကို ပြန်ပေးသည် (`-1` = မရှိ)။
- [x] **Render** (`render/system.ts`): `renderBracket()` — ဖြည့်မထားသော
      stroked path၊ `style.stroke.bracket` အထူ။ Brace group သည်
      ရှိပြီးသား SMuFL `brace` glyph renderer ကို ပြန်သုံးသည် (part တစ်ခု၏
      staff များအတွက် သုံးသည့် တူညီသော primitive)။
- [x] **Style**: `staff.bracketDistance` (1.6), `staff.bracketHook` (0.6),
      `staff.bracketNestGap` (0.9)။ Nesting depth = group တစ်ခု
      အတွင်းရှိ group အရေအတွက် — အပြင်ဘက် group သည် ပို၍ အပြင်သို့ ထွက်သည်။
- [x] **Renderer** (`render-from-musicxml.ts`): bracket တစ်ခုသည် system တစ်ခုလျှင်
      တစ်ခါ ဆွဲသည် (systemOrigins ကို ဖြတ်၍)၊ group ၏ ပထမ part ၏ ပထမ staff
      ထိပ်မှ နောက်ဆုံး part ၏ နောက်ဆုံး staff အောက်ခြေအထိ။ `group-barline`
      ရှိလျှင် barline ကို အောက်သို့ ချဲ့သည် (bottom ကို ရွှေ့ပြီး height
      ကို တူညီစွာ တိုးသည် — height ကို ချည်း တိုးလျှင် အပေါ်သို့ ထွက်သွားမည်)။
      `brace` group တစ်ခုတည်းသော part ကို ခြုံလျှင် ထို part ၏ ကိုယ်ပိုင်
      brace နှင့် ထပ်မဆွဲ။
- [x] **ViewBox**: scroll mode တွင် group symbol များ ဘယ်ဘက်သို့ ထွက်သလောက်
      `viewBoxMinX`/`viewBoxWidth` ကို ချဲ့သည် — မချဲ့လျှင် အပြင်ဘက်
      bracket ကို ဖြတ်ပစ်မည်။
- [x] **Test** (`test/unit/part-group.test.js`, 18 test): member range၊ nested
      group၊ symbol ခြောက်မျိုး၊ `none` (symbol မရှိ၊ barline ရှိ)၊ default
      bracket၊ diagnostic လေးမျိုး၊ writer roundtrip၊ group မရှိသော score
      မပြောင်းလဲခြင်း၊ `groupBarlineEnd`၊ bracket shape/style၊
      renderBracket path၊ system တစ်ခုလျှင် bracket တစ်ခု၊ brace glyph vs
      bracket path၊ nesting offset၊ group barline ချိတ်ဆက်မှု၊ page mode
      system အရေအတွက်၊ `bracketDistance` reach + viewBox။

#### L.5 — §9.20 `<wavy-line>`: trill extension (ပြီး)

MuseScore တွင် trill သည် သူ့ glyph နှင့်အတူ ညာဘက်သို့ လှိုင်းမျဉ်း ဆွဲသည်။
ယခု ဤ engine တွင်လည်း ထိုသို့။

- [x] **Model** (`core/note.ts`): `wavyLineStarts`/`wavyLineStops` — span
      တစ်ခုကို endpoint နှစ်ခုအဖြစ် ဖတ်သည်၊ slur နှင့် တစ်ပုံစံတည်း။
      `number` မပါလျှင် 1 (MusicXML ၏ default)။
- [x] **Parser** (`parser/musicxml/notations.ts`): `start`/`stop` ကို ဖတ်သည်၊
      `continue` ကို မှတ်တမ်းမတင်ဘဲ လျစ်လျူရှုသည်၊ အခြား type များအတွက်
      `UNSUPPORTED_WAVY_LINE_TYPE`။ `<wavy-line>` ကို "unsupported ornament"
      diagnostic မှ ဖယ်ထုတ်ပြီး။
- [x] **Writer** (`parser/musicxml/write.ts`): `<ornaments>` ထဲသို့
      `<wavy-line type="start|stop" number="N"/>` ပြန်ရေးသည်၊ `number` ကို 1
      ဖြစ်လျှင် ချန်ထားသည်။ Parse → write → parse roundtrip test ရှိသည်။
- [x] **Geometry** (`geometry/wavy-line.ts`): `computeWavyLineShape()` က
      span ထဲသို့ half-wave အပြည့်အစုံ ထည့်သည် (အစွန်းနှစ်ခုစလုံး centre line
      ပေါ် ကျသည်)၊ `wavyLinePath()` က quadratic ကို အလှည့်ကျ အပေါ်/အောက်
      ဆွဲသည်။ တစ် wavelength အောက်တိုလျှင် ပုံသဏ္ဌာန် မဆွဲဘဲ ငြင်းသည်။
- [x] **Style**: `ornament.wavyAmplitude` (0.35), `ornament.wavyWavelength` (1.0),
      `ornament.wavyLineWidth` (0.12) — Bravura ၏ `wiggle` glyph ကို စံထား၍၊
      glyph ကို tile မလုပ်ဘဲ ဆွဲသည် (arbitrary span ကို အလျား တိတိကျကျ
      ဖြည့်နိုင်ရန်)။
- [x] **Renderer**: `renderWavyLine()` — ဖြည့်မထားသော stroked path (slur/tie
      ၏ lens မဟုတ်၊ engraving တွင် trill extension သည် အတူတူ အထူ)။
      Span သည် slur ကဲ့သို့ `pendingWavy` ဖြင့် barline ကို ကျော်သည်၊
      system ကွဲလျှင် `splitAcrossSystems` ဖြင့် ခွဲသည်။ Ornament cursor ၏
      အလယ်အမြင့်တွင် တည့်တည့် ရှိသည်။
- [x] **Diagnostics**: `UNMATCHED_WAVY_LINE` (stop မရှိသော start၊ measure
      အတွင်း stop မရှိသော start၊ part အဆုံးတွင် ကျန်သော start)။
- [x] **Test** (`test/unit/wavy-line.test.js`, 14 test): shape ငြင်းခြင်း၊
      half-wave fit၊ style reach၊ path ၏ crest/centre line၊ parse (default
      number, numbered span, continue, diagnostic မဟုတ်ခြင်း)၊ write roundtrip၊
      render (level၊ တစ်ကြောင်းတည်း)၊ unmatched နှစ်မျိုး၊
      `wavyAmplitude` reach၊ barline ကျော်သော span။

#### L.4 — အခုမလုပ်ရသေးသော (Plan ထဲ ရေးထည့်ထားသည် — နောက် pass များအတွက်)

ဤစာရင်းသည် "ပြီးပြီ" ဟု မဆိုရသေးသည့် အရာများ၏ တစ်ခုတည်းသော နေရာ ဖြစ်သည်။
MuseScore တွင် ရှိပြီး ဤ engine တွင် မရှိသေးသော အရာများ —

- [ ] **Trill acceleration**: `<wavy-line>` ကို ယခု ဆွဲသည် (အောက် L.5)၊
      သို့သော် အတိုးအလျော့ (accel/rit) ကို မဖော်ပြသေး။
- [ ] **Ornament accidental**: `<ornaments><accidental-mark>` — အောက်တွင် ရှိပြီးသား။
- [ ] **Part-group အမည်နှင့် indent**: `<group-name>` ကို ဖတ်ပြီး သိမ်းသည်၊
      သို့သော် စာသား (group name band) ကို မဆွဲသေး။ Bracket အတွက် system
      ၏ ဘယ်ဘက် margin ကို ကျယ်ပေးခြင်း (indent) ကို scroll mode တွင်
      viewBox ဖြင့် ဖြေရှင်းသည်၊ page mode တွင် `page.marginLeft` ကို
      မတိုးသေး။ (အောက် L.6 တွင် ဆွဲပြီးသားအပိုင်း)။
- [ ] **`<system-left-margin>` / `<system-right-margin>`**: ဖတ်ပြီး မသုံးသေး
      (အကြောင်းရင်း — L.9 ၏ အဆုံးတွင်)။
- [ ] **`<system-layout><system-distance>` ၏ page အလိုက် ကွဲပြားမှု**: ယခု
      score-wide အကြီးဆုံးတန်ဖိုးကို ယူသည်; `<print>` တစ်ခုချင်းက ကိုယ့်
      system အတွက် သီးခြား ပြောနိုင်သေးသည်။
- [ ] **Cross-staff notes/beams** (`<staff>` ကို ကျော်လွန်၍ ဆွဲခြင်း)။
- [ ] **Automatic condensing** (part များကို တစ်လိုင်းတည်း ပေါင်း)။
- [ ] **Free-form escape**: `<other-articulation>`, `<other-ornament>`,
      `<other-dynamics>` တို့၏ စာသား/text ကို မဆွဲ။
- [ ] **Ornament accidental**: `<ornaments><accidental-mark>` ကို ဖတ်သည်
      မဟုတ်၊ မဆွဲ။
- [ ] **Trill/mordent playback**: mark များကို အသံမထုတ် (notation-only)။
- [ ] **Articulation multi-voice rule**: §9.19 ၏ voice နှစ်ခုရှိလျှင် stem ဘက်သို့
      ရွှေ့သော exception ကို မလုပ်ရသေး (single-voice default သာ)။
- [ ] **Style table ၏ ကျန် section များ** (L.1 ပြီးနောက် ကျန်သည်များ):
      `note.smallNoteMag` (ဖိုင်၏ `<note-size type="small">` — grace/cue မဟုတ်သော
      သေးသည့် note), `note.smallStaffMag`/`smallClefMag` (cue staff နှင့်
      လယ်ကွင်းထဲ clef), `stem.slash*` (grace-note slash), `staff.braceDistance` (brace
      နှင့် staff အကွာအဝေး), `beam.distance`/`useWideBeams`/`wideBeamMinLength`
      (wide-beam convention ကို geometry က မသုံးသေး), `accidental.*` ၏ font
      fallback များ၊ `measure.minWidth` ၏ justify နောက်ပိုင်း အပိုင်း။



## လုပ်ဆောင်မှုအစဉ်

အကြံပြုထားသောအစဉ်မှာ **C → A → B → D → F → G → H → E → I → J** ဖြစ်သည်။ Part C (MuseScore-derived အားလုံး ဖယ်ရှားခြင်း) ကို အရင်ပြီးအောင်လုပ်ပြီး clean provenance baseline တစ်ခုရမှ ကျန်အလုပ်များကို ယုံကြည်စိတ်ချစွာ ဆက်လုပ်နိုင်မည်။

---

## သမိုင်းမှတ်တမ်း (အကိုးအကား)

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

### R2 SoundFont integration milestone — 2026-11-13

- [x] Notation playback event များတွင် `midiNotes` နှင့် `durationTicks` ထည့်ပြီး Sound Engine scheduling အတွက် typed data ပေးရန်။
- [x] R2 `soundfonts/manifest.json` ကို fetch/cache လုပ်ပြီး versioned SoundFont object path မှ `.sf2/.sf3` တစ်ကြိမ် load လုပ်ရန်။
- [x] SpessaSynth AudioWorklet ဖြင့် SoundFont ကို WebAudio output သို့ချိတ်ပြီး Notation Lab play/pause/volume lifecycle နှင့် ချိတ်ရန်။
- [x] Unpitched percussion mapping နှင့် MusicXML instrument program/bank routing ကို ထပ်တိုးရန်။ `midi-unpitched` က GM key number ဖြစ်လာပြီး unpitched note များ တကယ်မြည်ကြသည် (`buildEventStream` က `midiNotes` ထုတ်သည်)။ `<midi-program>`/`<midi-bank>`/`<midi-channel>` ကို `PlaybackTrack` တွင် သယ်ဆောင်ပြီး `assignTrackRouting()` (pure) က channel ခွဲပေးသည် -- percussion သည် GM channel 10 (index 9) အမြဲရသည်။ `INVALID_MIDI_PROGRAM`/`INVALID_MIDI_BANK`/`INVALID_MIDI_CHANNEL` diagnostic များ ထည့်ပြီး; MusicXML 1-based → MIDI 0-based ကို W3C spec အတိုင်း လျှော့သည်။ `test/unit/instrument-routing.test.js` နှင့် `test/unit/soundfont-routing.test.js` က စစ်သည်။

**Completion criterion (Part C):** the engine must have no build-time dependency on GPL-3.0-only source or tables, and every remaining default must name the public specification it comes from. `npm run verify` must be green. Both hold: 1280/1280 tests pass, and no engine module imports a MuseScore file.
