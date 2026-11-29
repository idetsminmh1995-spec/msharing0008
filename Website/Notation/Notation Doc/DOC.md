# Notation Engine — Code Review နှင့် ပြီးစီးပြီးသားများ

**သုံးသပ်ရက်စွဲ:** 2026-11-13

**Source:** chat မှတင်ပေးထားသော `notation-engine.rar`
**Repository လမ်းကြောင်း:** `Website/Notation/Notation Engine/`

## ဤအလုပ်တွင် ပြီးစီးခဲ့သောအရာများ

- [x] RAR archive ကို integrity-test လုပ်ခဲ့သည်။ `unrar t` ၏ရလဒ်မှာ `All OK` ဖြစ်သည်။ Archive စာရင်းတွင် entry 406 ခုရှိပြီး `notation-engine/` root တစ်ခုတည်းအောက်တွင်သာရှိကာ path traversal path မတွေ့ခဲ့ပါ။
- [x] Archive ထဲမှ root contents ကို `Website/Notation/Notation Engine/` ထဲသို့ တစ်ဆင့်ပိုသော nested `notation-engine/` folder မဖန်တီးဘဲ ထည့်သွင်းခဲ့သည်။ ရရှိလာသော file 372 ခု၏စုစုပေါင်းအရွယ်အစားမှာ 7.4 MB ခန့်ဖြစ်သည်။ Source, tests, package manifests နှင့် bundled `dist/` တို့ပါဝင်သည်။
- [x] Core/parser/render/layout/playback/export modules, public API entry points, test inventory, package/build scripts နှင့် module README များကို static code review လုပ်ခဲ့သည်။
- [x] ဆက်လက်လုပ်ဆောင်ရန် roadmap ကို [`../Notation Plan/PLAN.md`](../Notation%20Plan/PLAN.md) တွင်ရေးသားခဲ့သည်။
- [x] လက်ရှိ implementation နှင့် review ကန့်သတ်ချက်များကို ဤ Doc တွင် မှတ်တမ်းတင်ခဲ့သည်။
- [x] R2 SoundFont integration ကို `src/soundfont/browser.ts` တွင် `R2SoundFontEngine` အဖြစ် ထည့်ပြီး manifest/cache/SF2-SF3 AudioWorklet playback ကို Website Notation Lab နှင့် ချိတ်ထားသည်။ Unpitched percussion note များသည် `midi-unpitched` GM key number ဖြင့် တကယ်မြည်ပြီး၊ `<midi-program>`/`<midi-bank>`/`<midi-channel>` routing ကို `assignTrackRouting()` (`src/playback/routing.ts`) က channel ခွဲပေးသည် (percussion → GM channel 10 index 9)။
- [x] PLAN.md Part E: instrument-neutral note mapping ကို သီးခြား typed layer အဖြစ် `src/mapping/` တွင် ခွဲထုတ်ပြီးဖြစ်သည်။ `MappingRegistry` (ordered profiles + precedence + diagnostics), `InstrumentProfile`, `GenericPitchedProfile` (instrument မသိသော pitched note အားလုံး), `UNPITCHED_PERCUSSION_PROFILE` (GM drum logic), နှင့် `MappingProfile` customization/persistence ပါဝင်သည်။ Renderer သည် `resolveNoteRendering` မှတစ်ဆင့် ဤ layer ကို ခေါ်သည်။ Mapping သည် sounding pitch/playback ကို မထိပါ; ရှိပြီးသား visual-regression snapshots အားလုံး မပြောင်းဘဲ pass ဖြစ်သည်။

- [x] Editor dock ၏ `⋯` tab ကို အကောင်အထည်ဖော်ပြီးဖြစ်သည် (`buildMorePanel()`). ယခင်က `ready: false` placeholder ဖြစ်ခဲ့ပြီး နှိပ်လျှင် "not wired up yet" သာ ပြောခဲ့သည်။ ယခု tab သည် တကယ့် panel ဖြစ်ပြီး လက်ရှိ part ၏ instrument surface (drums → pads, fretted → fretboard, ကျန် → 88-key) နှင့် Mixer ကို အတူ ပြသည်။ `SIDEBAR_TABS` ထဲ ထည့်ထားသဖြင့် reload လျှင်လည်း ပြန်ပွင့်သည်; `sidebarPanelSignature()` က part/instrument ပြောင်းလျှင် panel ကို ပြန်ဆွဲသည်။ `test/unit/editor-integration.test.js` ၏ `the ⋯ tab` suite (test ၃ ခု) က ဖုံးထားသည်။
- [x] MuseScore 4 ၏ `Add Palettes` စာရင်း (၂၉ အုပ်စု, `src/palette/internal/palettecreator.cpp`) နှင့် editor ၏ catalogue (၂၀ အုပ်စု) ကို တိုက်စစ်ပြီးဖြစ်သည်။ Engine က မပံ့ပိုးသေးသည့် အုပ်စုများ — Breaths & pauses (parse/render မရှိ), Brackets, Fingerings (parse ရှိ၊ render မရှိ), Fretboard diagrams, Frames, Accordion, Bagpipe embellishments, Handbells, Harp — ကို မထည့်ရသေးပါ။ Beam properties မှာမူ engine က `<beam>` ကို parse/render လုပ်နိုင်ပြီး editor command သာ မရှိသေးပါ။
- [x] Guitar staff ↔ Tab တစ်ပြိုင်တည်း ရေးခြင်းကို စစ်ဆေးပြီးဖြစ်သည်။ Fretboard မှ ရေးခြင်း၊ notation staff မှ ရေးခြင်း၊ Delete၊ Properties ၏ pitch/duration/staff၊ accidental palette အားလုံး `mirrorCounterpart()` မှတစ်ဆင့် staff နှစ်ခုလုံးသို့ ရောက်သည် (`a guitar part that prints notation and tab` suite)။

## Engine ၏ လက်ရှိဖွဲ့စည်းပုံ

`src/index.ts` သည် public barrel ဖြစ်သည်။ အဓိက flow မှာ `parseMusicXml(xmlText)` → `ParseResult` → `renderParsedMusicXml(parsed, { config })` ဖြစ်ပြီး shortcut `renderFromMusicXml(xmlText, options)` သည် parse/render ကို တစ်ခါတည်းလုပ်ကာ `{ svg, diagnostics, playback }` ပြန်ပေးသည်။ တူညီသော score ကို config ပြောင်းပြီး ပြန်ထုတ်လိုလျှင် parsed result ကို ပြန်အသုံးပြုနိုင်သည်။

| Layer | လက်ရှိ code ၏တာဝန် |
|---|---|
| `src/core/` | Pitch, Duration, Note, Rest, Chord, Voice, Measure, Part, Score အပါအဝင် instrument-neutral score model နှင့် tick math |
| `src/parser/musicxml/` | MusicXML parse, attributes/cursor, notes/voices/chords, directions, notations, metadata, diagnostics |
| `src/parser/midi/` | MIDI byte stream မှ notes နှင့် tempo/time/key-signature meta events ကို parse လုပ်ခြင်း |
| `src/glyphs/` | SMuFL glyph names နှင့် bundled Bravura metadata/metrics |
| `src/geometry/`, `src/render/` | Staff-space geometry တွက်ချက်ခြင်းနှင့် SVG markup/DOM string တည်ဆောက်ခြင်း |
| `src/layout/` | Spacing, skyline clearance, continuous scroll နှင့် page/system layout |
| `src/timing/`, `src/playback/` | Tempo/tick conversions, MIDI-ready event stream, position mapping, cursor/playhead နှင့် repeat unfolding |
| `src/soundfont/` | R2 manifest/cache, SoundFont binary loading နှင့် SpessaSynth WebAudio adapter |
| `src/drums/`, `src/notation-defaults/` | Drum mapping/overrides နှင့် engine ကိုယ်ပိုင် notation defaults (clef, drum kit, string/tab, engraving style, spacing law) နှင့် source provenance |
| `src/mapping/` | Instrument-neutral note mapping layer: `MappingRegistry`, `InstrumentProfile`, generic pitched fallback, unpitched percussion profile, precedence diagnostics နှင့် `MappingProfile` customization/persistence |
| `src/export/`, `src/debug/` | SVG/PNG/PDF export helpers, diagnostic filtering နှင့် layout/debug overlays |
| `src/config/` | `EngineConfig`, defaults နှင့် field-by-field `resolveConfig()` merge |

## Code ထဲတွင် ရှိပြီးသား capabilities

### Parsing နှင့် score data

- MusicXML parser သည် partwise/timewise score အတွက် typed `Score` data ထုတ်ပေးပြီး voices, notes/rests/chords, multi-part/staff attributes, divisions/ticks, positioned attribute changes နှင့် diagnostics ကို ကိုင်တွယ်ထားသည်။
- Side tables အနေဖြင့် tempo marks, dynamics/directions, octave shifts, harmony, print/layout breaks, instrument mapping, score defaults/identity/credits တို့ကို ထိန်းထားသည်။ Parsing result အားလုံးကို `Score` core type ထဲ ထည့်မထားခြင်းမှာ intentional design ဖြစ်သည်။
- MXL (`.mxl`) အတွက် `unzipMxl(bytes, domParser)` ရှိသော်လည်း MXL bytes ကို `renderFromMusicXml()` ထဲ တိုက်ရိုက်ပေးသည့် API မဟုတ်ပါ; unzip ပြီး XML text ကို MusicXML API သို့ပေးရသည်။
- MIDI `parseMidiFile(bytes)` သည် format 0/1 ကို parse လုပ်ပြီး file PPQ မှ internal 480 ticks-per-quarter သို့ normalize လုပ်သည်။ Format 2 နှင့် SMPTE timing ကို diagnostic ဖြင့် reject လုပ်သည်။ MIDI output သည် note/meta timeline သာဖြစ်ပြီး လက်ရှိ API တွင် MIDI→`Score` conversion သို့ MusicXML renderer နှင့်ပေါင်းထားသော high-level flow မရှိပါ။

### Engraving, layout နှင့် playback

- SMuFL glyph table နှင့် Bravura metadata ကို အသုံးပြုပြီး notes/rests, accidentals, clefs, key/time signatures, stems/flags/beams, ties/slurs/tuplets, dynamics/hairpins, lyrics, chord symbols, rehearsal marks, tablature စသည်များအတွက် geometry/render code ပါဝင်သည်။
- `EngineConfig` မှ color/font/layout/cursor/notehead/beam/spacing/page/drum/text/debug options များကို override လုပ်နိုင်သည်။ Scroll နှင့် page mode, spacing laws, skyline staves clearance, explicit break hints တို့ကို layout layer က ကိုင်တွယ်သည်။ Page mode သည် system အမြင့်ကို ထည့်သွင်းစဉ်းစားပြီး (`Page.height`/`PageLayout.totalHeight`) system တစ်ခုသည် usable height ထက် မြင့်လျှင် page ကို ချဲ့သဖြင့် clipping/overlap မဖြစ်ပါ။ `planResize()` က resize ကို pure-scale (O(1)) သို့မဟုတ် re-flow အဖြစ် ဆုံးဖြတ်ပေးသည်။
- Playback layer သည် score/layout ပေါ်အခြေခံသော note event stream, stable event ID, pitched MIDI note number/duration, written/performance repeat position mapping, cursor/playhead position helpers တို့ကိုပေးသည်။ Core engine သည် audio context ကို မဖွင့်ဘဲ သီးခြား `R2SoundFontEngine` host adapter က R2 နှင့် WebAudio playback ကို ကိုင်တွယ်သည်။
- Notation defaults အားလုံးကို `src/notation-defaults/` ထဲတွင် ထားရှိပြီး table တစ်ခုချင်းစီက ၎င်းလာသည့် public specification (`musicxml`, `smufl`, `gm1`, `drumNotation`) သို့မဟုတ် engine ၏ကိုယ်ပိုင်ရွေးချယ်မှု (`houseStyle`) ကို `DefaultsSource` ဖြင့်ဖော်ပြထားသည်။ Drum kit သည် General MIDI 1 percussion map အတိုင်းဖြစ်ပြီး engraving thickness များသည် bundled Bravura font ၏ `engravingDefaults` မှလာသည်။ Engine သည် မည်သည့် third-party GPL-3.0-only table ကိုမျှ မှီခိုခြင်းမရှိတော့ပါ။
- Export layer တွင် SVG, PNG နှင့် PDF helpers ပါဝင်သည်။ PDF သည် vector PDF မဟုတ်ဘဲ raster image များဖြင့်ဖွဲ့ထားသည်။ Browser သို့မဟုတ် host-provided backend လိုအပ်နိုင်သည်။ `exportPng()` သည် raster slice တစ်ခုကိုသာ ပြန်ပေးသည်။

## Test source ရှိမှုနှင့် မစမ်းသပ်ရသေးသောအချက်

Repo ထဲတွင် unit test file 102 ခု၊ visual snapshot file 29 ခု၊ fixture file 60 ခုနှင့် performance test 1 ခုရှိသည်။ Tests သည် core, parsers, notation geometry, page/scroll layout, timing/alignment, playback/cursor/repeats, drums, config, exports နှင့် visual render cases များကို cover လုပ်ရန်ရေးသားထားသည်။

**လက်ရှိ integration verification:** `npm run verify` (typecheck + lint + format:check + build + API doc + fixture matrix + unit/visual tests) သည် **1295/1295 pass** ဖြစ်သည်။ Fixture matrix (`Notation Plan/Documentation/MusicXML-Fixture-Matrix.md`) ကို `scripts/generate-fixture-matrix.mjs` မှ generate လုပ်ပြီး `npm run fixtures:check` က drift ကို စစ်သည်။ Build/verify destination ကို `Website/Website/assets/` သို့ reconcile ပြီးဖြစ်ပြီး `test/unit/website-bundle.test.js` က app bundle နှင့် cache key ကို စစ်သည်။ `test/unit/own-provenance.test.js` က engine `src/` ထဲတွင် third-party notation program ၏ provenance ပြန်မဝင်လာစေရန် guard လုပ်သည်။ Runtime config validation (`resolveConfigWithDiagnostics`) နှင့် tempo-event validation (`INVALID_TEMPO_EVENT`) အတွက် tests ပါဝင်သည်။ Instrument transposition (`<transpose>`) ကို sounding pitch အဖြစ် playback/MIDI alignment တွင် အသုံးချပြီး notation ကို written pitch အတိုင်း ဆက်ထားသည် (`test/unit/transposition.test.js`)။ MusicXML element support matrix ကို `Notation Plan/Documentation/MusicXML-Support.md` တွင်၊ fixture တစ်ခုချင်း၏ behavior/provenance matrix ကို `Notation Plan/Documentation/MusicXML-Fixture-Matrix.md` တွင် မှတ်တမ်းတင်ထားသည်။ Performance budget test သည် sandbox runtime တွင် timing overrun ဖြစ်နိုင်သေးသည်။ SoundFont binary ကို R2 runtime asset အဖြစ်သာထားသောကြောင့် local test တွင် actual audio render မပါဝင်သေးပါ။ Notation Lab editor တွင် note ရေးခြင်း (staff click, letter key, duration/accidental/chord, arrow-key transpose) နှင့် **ရေးစဉ် အသံကြားခြင်း** (engine `midiNoteNumber()` + sound engine `preview()`) ပါဝင်သည်; `test/unit/midi-note-number.test.js` က preview နှင့် playback event stream သည် MIDI note တူတူ ရကြောင်း စစ်သည်။ (PLAN.md Part K) Editor သည် `notation-editor.html` ကို `?intent=` မပါဘဲ (သို့) file handoff မပါဘဲ ဖွင့်လျှင်လည်း starter score တစ်ခုကို အမြဲ ဖွင့်ပေးသဖြင့် ရေးစရာ staff အမြဲ ရှိသည်။ Note-input mode တွင် staff click သည် အမြဲ ရေးသည် — ရှိပြီးသား note ပေါ် click လုပ်လျှင် ထို note ကို replace (Shift → chord) ဖြစ်သည်; note ကို select/transpose လုပ်လိုလျှင် note input ကို ပိတ်ရမည် (`test/unit/editor-integration.test.js` တွင် စစ်သည်)။

## Part L — style မျက်နှာပြင် တစ်ခုတည်း နှင့် notation object အပြည့်အစုံ (2026-11-29)

- **`config.style`** (`src/config/style.ts`): `ENGRAVING_STYLE` ကို field တစ်ခုချင်း
  override လုပ်နိုင်သော deep-partial table အဖြစ် ဖွင့်ထားသည်။ `resolveStyle()` က
  deep merge + deep freeze လုပ်ပြီး caller ပြောင်းခဲ့သော dotted path များကို
  `overridden` set အဖြစ် ပြန်ပေးသည်။ `resolveConfig()` က `config.style` နှင့်
  `config.styleOverrides` ကို သယ်သည်။ Default (override မပါ) သည်
  `ENGRAVING_STYLE` အတိအကျဖြစ်သဖြင့် ရှိပြီးသား SVG snapshot အားလုံး byte-identical။
- **Precedence ကို တစ်နေရာတည်း သတ်မှတ်သည်:** file ၏ `<line-width>` > style
  override > font ၏ `engravingDefaults` > house table။ `STROKE_STYLE_PATHS` က SMuFL
  stroke key တစ်ခုချင်းကို style path သို့ ချိတ်သည်; `lineWidth()` နှင့်
  `barlineEngravingMetrics()` (styled tier အသစ်) နှစ်ခုလုံး ထို order ကို ကျင့်သည်။
- **Renderer က `theme.style` ကို ဖတ်သည်** — ယခင် module-load constant များ
  (`MARK_INK_GAP`, `SLUR_GAP`, `DYNAMIC_GAP`, `BAR_NUMBER_GAP` ... ) အစား
  articulation/ornament/fermata gap, slur/tuplet gap, dynamic gap, tempo gap,
  bar-number band, volta band, accidental leading room, arpeggio gap/margin,
  grace-note gap နှင့် chord-symbol/words/rehearsal text band အားလုံး style table မှ။
  Stem အရှည် (`computeStemLength`), slur/tie တံတားအမြင့် (`arcHeightForSpan`),
  pedal နှင့် octave-shift metrics တို့လည်း resolved table ကို လက်ခံသည်။
- **System header, dot, rest, voice နှင့် beam:** `computeSystemHeader`/`headerLeadingPad`
  က `style.header` နှင့် `style.barlineSpacing` ကို ဖတ်ပြီး layout pass နှင့်
  drawing pass နှစ်ခုစလုံး တစ်ခုတည်းသော table ကို ရသည်။ `dotPlacements`/
  `chordDotPlacements`/`dotsAdvance` က `note.dot*`, `defaultRestY`/`restY` က
  `rest.wholeRestLineOffset`, `voiceRestOffset` က `rest.multiVoiceOffset` ကို
  ဖတ်သည်။ `renderBeam` ၏ hook အရှည်က `style.beam.minLength` မှ။
- **§9.20 `<wavy-line>` (trill extension):** `<ornaments>` ထဲက `start`/`stop`
  ကို `wavyLineStarts`/`wavyLineStops` အဖြစ် ဖတ်သည် (slur နှင့် တစ်ပုံစံတည်း)။
  `computeWavyLineShape()` က span ထဲသို့ half-wave အပြည့်အစုံ ထည့်သည်၊
  `wavyLinePath()` က quadratic လှိုင်း ဆွဲသည်၊ `renderWavyLine()` က stroked
  path အဖြစ် ချသည်။ အတိုင်းအတာများသည် `ornament.wavyAmplitude`/
  `wavyWavelength`/`wavyLineWidth` မှ။ Barline တစ်ခုကို ကျော်နိုင်သည်၊
  system ကွဲလျှင် ခွဲဆွဲသည်။ `<wavy-line>` ကို write ပြန်လုပ်လျှင်
  `<ornaments>` ထဲသို့ ပြန်ရေးသည် (roundtrip)။
- **§9.20 `<accidental-mark>`:** Ornament တစ်ခုကို ဘယ် accidental နှင့်
  ကစားရသည်ကို `<ornaments><accidental-mark>` က ပြောသည်။ Model တွင်
  `OrnamentAccidental { glyphName, placement }` အဖြစ် (MusicXML တန်ဖိုး
  မဟုတ်ဘဲ **SMuFL glyph**) သိမ်းသည်၊ ထို့ကြောင့် `smufl="..."` နှင့်
  `sharp` ကဲ့သို့ တန်ဖိုး နှစ်မျိုးလုံး တစ်လမ်းတည်း ဖတ်သည်။ Render တွင်
  ornament ၏ ညာဘက်၊ ink အကွာအဝေးဖြင့် ဆွဲပြီး `placement` က အပေါ်/အောက်
  ကို ရွေးသည်။ အရွယ်သည် `ornament.accidentalScale` (0.67)၊ အကွာအဝေးက
  `ornament.accidentalGap`။ မသိတန်ဖိုးအတွက် `UNSUPPORTED_ORNAMENT_ACCIDENTAL`။
- **§9.7 `<bar-style>`:** MusicXML ၏ style ၁၁ မျိုးလုံးကို ဆွဲသည် —
  `regular`, `dotted`, `dashed`, `heavy`, `heavy-heavy`, `heavy-light`,
  `light-heavy`, `light-light`, `tick`, `short`, `none`။ Stroke အားလုံးသည်
  `barlineEngravingMetrics()` မှလာသည် (file ၏ `<line-width>` → host style →
  font `engravingDefaults` → house)၊ ထို့ကြောင့် dotted ၏ အစက်သည် dash နှင့်
  တစ်နေရာတည်းက gap ကို သုံးသည်။ `tick` သည် stroke အမျိုးအစားအသစ်ဖြစ်ပြီး
  staff ထိပ်လိုင်းမှ `barline.tickLength` အောက်သို့ ဆွဲသည်။ `short` သည်
  multi-staff part ၏ ပထမ staff တစ်ခုတည်းသာ ဖုံးသည်၊ `none` ဆိုလျှင် လုံးဝ
  မဆွဲဘဲ header ကလည်း နေရာ မပေးပါ။ မသိ style အတွက် `UNSUPPORTED_BAR_STYLE`။
- **§10.4 `<part-group>`:** `<part-list>` ထဲက group များကို အစဉ်လိုက် ဖတ်၍
  member parts များကို INDEX အဖြစ် `Score.partGroups` တွင် သိမ်းသည်။
  symbol (`bracket`/`square`/`bracket-square`/`brace`/`line`/`none`) တစ်ခုလျှင်
  system တစ်ခုတွင် bracket တစ်ခု ဆွဲသည် — `computeBracketShape()` +
  `renderBracket()` (brace အတွက် ရှိပြီးသား SMuFL `brace` glyph)။
  `group-barline` = yes ဖြစ်လျှင် barline သည် အောက်ရှိ member များအထိ
  ဆက်သည် (`groupBarlineEnd()`)။ Nesting depth က အပြင်ဘက် group ကို ပို၍
  အပြင်သို့ ရွှေ့သည်။ Group များ၏ ဘယ်ဘက်အထွက်ကို scroll mode ၏ viewBox
  က ဖုံးအုပ်သည်။
- **Grand staff ဘယ်ဘက်အနား:** brace ရှိသော system သည် staff ကို brace ၏
  အကျယ် + 0.15sp ရွှေ့၍ စသည်; brace ကို system ၏ ဘယ်ဘက်အနားတွင် ဆွဲသည်။
  staff တစ်ခုတည်း score တွင် band မရှိ။
- **Tempo/words/rehearsal/chord symbol:** beat grid မဟုတ်ဘဲ သက်ဆိုင်ရာ note ၏
  တကယ့် x တွင် စသည်။
- **အကွေး တစ်ပုံတည်း — `ArcShape`:** slur နှင့် tie သည် `geometry/arc.ts` ရှိ
  ကွက်လပ် ၅ ခုတည်းဖြင့် ဆွဲသည်; `SlurShape`/`TieShape`/`TaperedLensGeometry` သည်
  ထို shape ၏ အမည်တူများ။ အမြင့်ကိုသာ ခေါ်သူက ကိုယ်ပိုင် စည်းမျဉ်းနှင့် တွက်သည်။
- **ရှည်လျားမှုမရှိသော beam — `beam.useWideBeams`:** beam မျဉ်းတစ်ကြောင်းသည်
  `beam.wideDistance` (1.0sp) ထက် တိုလျှင် ထိုအလျားအတိုင်း ဆွဲပြီး stem ကို
  ကျော်လွန်သည်; hook ဖြစ်လျှင် မိမိဘက်သို့သာ ရှည်သည်။ default မှာ ပိတ်ထားသဖြင့်
  ရှိပြီးသား ပုံများ မပြောင်း။
- **အစက်နှင့် accidental ကော်လံ — table မှ တိုင်းတာသည်:** augmentation dot ၏ အရွယ်ကို
  `note.dotMag` က ပေးသည် (မှင်ဗဟိုကို ဗဟိုပြု၍ ချုံ့သည်); chord တစ်ခု၏ accidental
  နှစ်ခု ကော်လံမျှဝေရန် လိုအပ်သော ဒေါင်လိုက်ကွာဟမှုကို
  `note.accidentalColumnClearance` (2.5sp) က ပေးသည်။ နှစ်ခုစလုံး၏ default သည်
  ယခင်ကိန်းဂဏန်းအတိုင်း ဖြစ်သဖြင့် ရှိပြီးသား ပုံများ မပြောင်း။
- **Slur နှင့် tie — ဆွဲသည့် ပုံစံ တစ်ခုတည်း:** နှစ်ခုစလုံးသည် `renderTaperedLens`
  (`src/render/tapered-lens.ts`) ကို ခေါ်သည်; `renderTie`/`renderSlur` သည် geometry
  ပေးပို့သည့် အမည်နှစ်ခုသာ (public API မပြောင်း)။ ကွေးသည် ကြေညာထားသည့် အမြင့်ကို
  တကယ်မီကြောင်း test က တိုက်ရိုက် တွက်ပြသည်။
- **Style knob တစ်ခုမျှ တိတ်ဆိတ်စွာ မသေ:** `ENGRAVING_STYLE` ထဲက ဖတ်သူမရှိသေး
  သော knob ၄၁ ခုကို `UNWIRED_STYLE_PATHS` တွင် အကြောင်းရင်းနှင့်တကွ စာရင်းပြုထားသည်;
  host က ထို path တစ်ခုကို set လျှင် `styleDiagnostics()` က
  `UNSUPPORTED_STYLE_PATH` warning ထုတ်သည် (တန်ဖိုးကို resolve လုပ်ပေးသည်)။
  `test/unit/style-coverage.test.js` က စာရင်းနှင့် source ကို နှစ်ဖက်စလုံးမှ
  တိုက်စစ်သဖြင့် knob အသစ် တစ်ခု ထည့်လျှင် — ဖတ်သည် သို့မဟုတ် စာရင်းထဲ ထည့်သည် —
  တစ်ခုခု လုပ်ရမည်။
- **သေးငယ်သော note (grace/cue) — အရွယ်ကို style table တစ်ခုတည်းမှ:**
  `reducedNoteScale(kind, fileDefaults, style)` က ဖိုင်၏
  `<note-size type="cue|grace">` ကို အရင်ယူပြီး၊ မရှိလျှင်
  `style.note.cueNoteMag` (0.75) / `graceNoteMag` (0.7) ကို ယူသည်။ Grace note
  သည် ယခင် **အရွယ်အပြည့်** ဆွဲနေခဲ့သည်; ယခု precomposed glyph နှင့် ၎င်း၏
  accidental ကို notehead ကို ဗဟိုပြု၍ `scale(...)` ဖြင့် ချုံ့သည်၊ ၎င်း run
  အတွက် ချန်ထားသော ကွက်လပ် (`graceNoteStep`) သည်လည်း scale နှင့်အတူ ကျသည်။
  Cue note ၏ အရွယ်က ယခင် module-load constant မှ လာခဲ့သဖြင့်
  `config.style.note.cueNoteMag` override မမီခဲ့ပါ — ယခု မီသည်။ Layout နှင့်
  draw နှစ်ခုစလုံး တူညီသော scale ကို သုံးသည်။
  Test: `test/unit/grace-note-size.test.js` (8)။
- **§16.3 `<system-distance>` / `<top-system-distance>`:** `<print><system-layout>`
  ထဲက ထို နှစ်တန်ဖိုးကို parse လုပ်ပြီး ယခင် **မသုံး**ခဲ့ပါ။ ယခု
  `computePageLayout()` က optional `PageVerticalSpacing` (`systemDistance`,
  `topSystemDistance`, `firstStaffInset`) ကို လက်ခံပြီး —
  `pitch = max(systemHeight, systemDistance)` (staff stack ထက် ငယ်သော pitch ကို
  မယူ)၊ ပထမ system ၏ အပေါ် staff မျဉ်းကို page အပေါ်အနားမှ `topSystemDistance`
  တိတိကျကျ ထားသည်။ Parameter မပါလျှင် output byte-identical။
  `<top-system-distance>` သည် ပထမ sheet တစ်ခုတည်းအတွက်; page ကြီးထွားမှုနှင့်
  vertical justification နှစ်ခုစလုံးက ထို pitch ကို အခြေခံသည်။
  Renderer က `prints` အားလုံးမှ အကြီးဆုံးတန်ဖိုးကို ယူသည် (`staff-distance`
  နှင့် တူညီသော မူဝါဒ)။ Test: `test/unit/page-vertical-spacing.test.js` (11)။
  `<system-left-margin>`/`<system-right-margin>` ကို မသုံးသေးပါ (`PLAN.md` L.9)။
- **`lineWidth()` ၏ နောက်ဆုံးအဆင့်သည် resolved table:** mapped stroke တစ်ခုချင်းအတွက်
  module-level `*_FALLBACK` constant မလိုတော့ပါ (ဆယ်ခုကို ဖျက်ခဲ့သည်)။
- **Layout projection:** `spacing`/`staves` ထဲတွင် style table နှင့် ထပ်နေသော
  ကိန်း ၆ ခုကို `resolveConfig()` က style override မှ ဖြန့်ပေးသည်; caller က
  knob ကို တိုက်ရိုက်ပေးလျှင် ထို knob က အနိုင်ရသည်။
- **Articulation ၁၅ မျိုး** (MusicXML 4.0 ၏ fixed set တစ်ခုလုံး) — placement family
  သုံးမျိုး (`noteheadSide`, `aboveStaff`, `besideHead`), glyph တစ်ခုချင်း bundled
  Bravura metrics နှင့်။ `other-articulation` သာ diagnostic။
- **Ornament ၁၀ မျိုး** — `inverted-mordent` ကို `ornamentShortTrill` ဖြင့်
  ဆွဲသည် (ယခင် "glyph မရှိ" ဆိုသော မှတ်ချက် မှားခဲ့သည်), `delayed-turn` ကို
  note ၏ ညာဘက်တွင် ဆွဲသည်။ `other-ornament` သာ diagnostic။
- **Test အသစ်:** `test/unit/style.test.js` (30), `test/unit/notation-marks-full.test.js`
  (12) နှင့် fixture `articulations-full.musicxml`။ ကျန်သော လိုအပ်ချက်များ
  (`<system-left-margin>`/`<system-right-margin>`, cross-staff, condensing, style table ၏
  ကျန် section များ) ကို `PLAN.md` Part L.4 တွင် စာရင်းထားသည်။

## နောက်ဆုံး engine plan

"နောက်တစ်ဆင့် လုပ်ဆောင်ရန်" အစီအစဉ်ကို [`../Notation Plan/PLAN.md`](../Notation%20Plan/PLAN.md) တွင် **Part A–L** အဖြစ် ပြန်ရေးထားသည်။ Part C (MuseScore-derived အားလုံး ဖယ်ရှားခြင်း) ကို အရင်ပြီးအောင်လုပ်ပြီး clean provenance baseline ရမှ ကျန်အလုပ်များကို ဆက်လုပ်ရမည်။

## တွေ့ရှိထားသော follow-up gaps / risks

1. **README drift (resolved):** `src/*/README.md` နှင့် `test/fixtures/README.md` တို့သည် `PLAN.md` ၏ Part များကို ညွှန်ပြီး၊ "Nothing here yet / Phase 1" placeholder စာသားနှင့် မရှိတော့သော `Doc/phase-*.md` cross-reference များ ဖယ်ရှင်းပြီးဖြစ်သည်။ `theme/` သည် `EngineConfig` ဖြင့် superseded, `plugins/` သည် use case မရှိသေးသဖြင့် intentionally deferred ဖြစ်သည်။ (PLAN.md Part B)
2. **MIDI boundary (resolved as a decision):** `parseMidiFile()` သည် MIDI event/meta reader အဖြစ်သာ ရှိမည်ဟု ဆုံးဖြတ်ပြီးဖြစ်သည် -- `MidiFile` (note list + tempo/time/key timeline) ပြန်သည်, `Score` မဟုတ်ပါ။ MIDI တွင် notation concepts (staff spelling/voice/beaming/clef) မပါသဖြင့် `midiFileToScore()`/`renderFromMidi()` ကို တမင်မဖန်တီးပါ; MIDI→notation policy သည် host ၏တာဝန်။ Boundary ကို root `README.md` ၏ "MIDI scope" အပိုင်းတွင် ဖော်ပြထားသည်။
3. **Staff-line/TAB integration (resolved):** `RenderCtx` က staff တစ်ခုချင်း၏ ကိုယ်ပိုင် line count ကို သယ်ဆောင်ပြီး renderer helper အားလုံး ဖတ်သည်; 1–6 line staves နှင့် TAB clef/staff ကို end-to-end test လုပ်ပြီးဖြစ်သည် (`test/unit/staff-line-count.test.js`)။
4. **Page reflow (resolved):** `planResize()` သည် pure-scale (`resizePureScale`, O(1)) နှင့် re-flow (cached `Score` မှ ပြန်ဆွဲ) ကို ခွဲဖော်ပြသည်။ `Page.height`/`PageLayout.totalHeight` ဖြင့် system တစ်ခုသည် usable height ထက် မြင့်လျှင် page ကို ချဲ့သဖြင့် clipping/overlap မဖြစ်တော့ပါ; ပုံမှန် page output မပြောင်းပါ (snapshots)။
4b. **Music-font metrics limitation:** glyph geometry (bBox/anchor/advance) သည် bundled Bravura metrics မှ လာသည်။ `config.fonts.musicFont` ကို Bravura မှ ကွဲပြားစွာ set လျှင် renderer က `MUSIC_FONT_METRICS` warning ထုတ်သည်; Bravura-compatible metrics ရှိသော SMuFL font သာ ပံ့ပိုးသည် (metrics provider abstraction မလုပ်ရသေးပါ)။
5. **Runtime validation:** `resolveConfig()` သည် defaults merge လုပ်သော်လည်း JavaScript caller များမှလာသော value ranges/enums ကို runtime အဆင့်တွင် အပြည့်အဝ validate မလုပ်ပါ။ Timing-map input values အတွက်လည်း zero/negative/non-finite cases ကို harden လုပ်ရန် roadmap ထဲတွင် ထည့်ထားသည်။
6. **Raster slicing:** `rasterizeSvg()` တွင် slice height rounding ကြောင့် အချို့ non-divisible dimension များတွင် pixel rows ပျောက်/ထပ်နိုင်သည့် risk ကို targeted test ဖြင့်စစ်ရန်လိုသည်။
7. **Build path (resolved):** Engine build script သည် bundle ကို `Website/Website/assets/` သို့ကူးပြီး API doc ကို `Website/Notation/Notation Plan/Documentation/API.md` သို့ရေးသည်။ `website-bundle.test.js` က bundle hash နှင့် cache key တိုက်ဆိုင်မှုကို စစ်ဆေးသည်။
8. **Visual tests:** SVG snapshot များရှိသော်လည်း browser render check သည် Chromium/font မရှိလျှင် skip ဖြစ်နိုင်သည်။ CI မှာ prerequisites ကိုပြတ်သားစွာသတ်မှတ်ရန်လိုသည်။
9. **Release / attribution (resolved):** Engine ကို internal-only ဆက်ထားသည် (`package.json` `private`, `0.0.0`) ဖြစ်သဖြင့် outbound LICENSE မထုတ်။ Redistribute လုပ်သည့် third-party component များ (fflate MIT, spessasynth_lib Apache-2.0, Bravura OFL 1.1) ကို `Notation Engine/THIRD-PARTY-NOTICES.md` တွင် မှတ်တမ်းတင်ထားသည်။ Bravura OFL notice ကို font နှင့်အတူ `sync-website-bundle.mjs` က ကူးပေးပြီး `website-bundle.test.js` က guard လုပ်သည်။ SoundFont များသည် R2 host asset ဖြစ်သဖြင့် repo တွင် မပါဝင်ပါ။ (PLAN.md Part I)

## ဒီ review မှာ မလုပ်ခဲ့သည့်အရာ

- Engine implementation ကို ပြင်ဆင်/feature အသစ်ရေးသားခြင်း မလုပ်ခဲ့ပါ။
- Project ၏ npm build/test scripts များကို မ run ခဲ့ပါ။
- Test suite pass/fail ကို အတည်မပြုခဲ့ပါ။
- Source comments ထဲတွင်ပါသည့် plan/phase ရည်ညွှန်းချက်များကို လက်ရှိ code behavior နှင့်မတူပါက အမှန်တရားအဖြစ် မယူဆခဲ့ပါ။
