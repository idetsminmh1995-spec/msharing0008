# M Sharing Notation Engine — Product Direction and Implementation Plan

**Status:** Product scope re-baselined; implementation is paused until this plan is accepted
**Scope date:** 2026-12-02
**Owner:** M Sharing
**Target:** MuseScore လို စာရွက်တေးဂီတ notation ကို ရေးနိုင်၊ ပြင်နိုင်၊ သိမ်းနိုင်၊ import/export လုပ်နိုင်ပြီး ပိုမိုတိုးချဲ့နိုင်သော M Sharing ကိုယ်ပိုင် Notation Engine

---

## 1. Product vision

M Sharing Notation Engine သည် ရိုးရိုး SVG notation renderer မဟုတ်ဘဲ **professional score authoring engine** ဖြစ်ရမည်။ User သည် အလွတ် score တစ်ခုမှ စတင်၍ staff၊ clef၊ key signature၊ time signature၊ note၊ rest၊ chord၊ tie၊ slur၊ dynamics၊ articulations၊ lyrics၊ parts နှင့် အခြား notation objects များကို တိကျစွာ ရေးသား/ပြင်ဆင်နိုင်ရမည်။ Score ကို page အဖြစ်လည်းကောင်း၊ continuous/scroll view အဖြစ်လည်းကောင်း reproducibly ထုတ်ပြနိုင်ရမည်။

Engine သည် host UI မဟုတ်ပါ။ သို့သော် UI/editor တစ်ခုက အောက်ပါလုပ်ဆောင်ချက်များကို မူတည်၍ တည်ဆောက်နိုင်ရန် document model၊ edit commands၊ layout၊ rendering၊ import/export နှင့် diagnostics တို့ကို ခိုင်မာသော API အဖြစ် ပေးရမည်။

### 1.1 MuseScore မှ လေ့လာမည့် product capability များ

MuseScore ကို **အလုပ်လုပ်နိုင်စွမ်း၏ reference point** အဖြစ်သာ သတ်မှတ်မည် — score creation, editing, engraving, playback-related timing data, parts, import/export နှင့် print-quality output ကဲ့သို့သော user needs များကို လေ့လာမည်။ Code၊ internal data structure၊ UI layout၊ icons၊ fonts၊ templates၊ fixtures၊ implementation detail တစ်စုံတစ်ရာကို ကူးယူမည်မဟုတ်ပါ။

### 1.2 M Sharing ၏ ကိုယ်ပိုင်အာရုံစိုက်မှု

M Sharing engine ကို အောက်ပါ engineering principles ဖြင့် ကိုယ်ပိုင်တည်ဆောက်မည် —

- **Semantic-first document:** output SVG ကို source of truth မထားဘဲ အဓိပ္ပာယ်ရှိသော score document ကို source of truth ထားမည်။
- **Deterministic engraving:** input document၊ options နှင့် engine version တူလျှင် layout/render output တူရမည်။
- **Command-based editing:** edit တိုင်းကို validate လုပ်နိုင်သော command/transaction အဖြစ် ကိုင်တွယ်ပြီး undo/redo နှင့် future collaboration အတွက် အခြေခံထားမည်။
- **Renderer independence:** SVG သည် ပထမဆုံး output ဖြစ်သော်လည်း document model နှင့် layout model ကို renderer တစ်ခုတည်းအပေါ် မချည်နှောင်ရ။
- **Responsive and accessible output:** page၊ screen၊ high-DPI၊ print နှင့် assistive technology များအတွက် semantic metadata/reading order ထည့်နိုင်ရန် architecture ထဲကတည်းက ထည့်စဉ်းစားမည်။
- **Extensibility:** instrument၊ notation style၊ exporter၊ layout rule နှင့် editor command များကို နောက်ပိုင်းတွင် extension အဖြစ် ထည့်နိုင်ရမည်။

---

## 2. မကူးယူခြင်းနှင့် originality policy

M Sharing Notation Engine သည် MuseScore-inspired capability ရှိနိုင်သော်လည်း **independent implementation** ဖြစ်ရမည်။

- MuseScore source code၊ GPL code၊ private implementation detail၊ test fixture၊ icon၊ font၊ SVG path၊ sound asset၊ UI artwork သို့မဟုတ် copied text များကို အသုံးမပြုရ။
- MuseScore ၏ class names၊ module names၊ file layout၊ data schema နှင့် API shape များကို တိုက်ရိုက်မတုပရ။
- Product requirement များကို user need အဖြစ် ရေးသားပြီး ကိုယ်ပိုင် domain model၊ naming၊ algorithms နှင့် tests ဖြင့် အကောင်အထည်ဖော်ရမည်။
- Third-party format specification (ဥပမာ MusicXML) ကို format standard အဖြစ်သာ implement လုပ်မည်။ License နှင့် attribution လိုအပ်ချက်ရှိသည့် dependency/asset များကို `Notation Doc` တွင် မှတ်တမ်းတင်မည်။
- မသေချာသော code/asset provenance ရှိပါက မသုံးဘဲ အသစ်ပြန်ရေးမည်။
- M Sharing logo၊ UI၊ notation glyphs၊ templates နှင့် style defaults များကို ကိုယ်ပိုင်ဖန်တီးမည်။

---

## 3. Scope boundary

### 3.1 ယခု project ၏ scope

လက်ရှိ repository scope သည် အောက်ပါ folder နှင့် ၎င်း၏ တိုက်ရိုက်သက်ဆိုင်သော files များသာ ဖြစ်သည် —

```text
Website/Notation/Notation Engine/
Website/Notation/Notation Plan/PLAN.md
Website/Notation/Notation Doc/DOC.md
```

Notation Engine ထဲတွင် source၊ tests၊ fixtures၊ build configuration နှင့် engine documentation များ ပါဝင်မည်။

### 3.2 မထိရမည့်အရာများ

အောက်ပါ modules များကို ယခု project အတွင်း မပြင်ရ —

- Video Engine
- Writer Engine
- Sound Engine / SoundFont assets
- host Website UI
- unrelated Website modules
- production deployment, account, collaboration backend

Notation Engine သည် timing/event information ပေးနိုင်သော်လည်း production audio synthesis သည် Sound Engine ၏ သီးခြားတာဝန်ဖြစ်သည်။

### 3.3 Engine အဖြစ် လည်ပတ်ရမည့် contract

Notation Engine သည် standalone application မဟုတ်ဘဲ **host-independent reusable engine/runtime** ဖြစ်ရမည်။ Video Engine၊ Writer Engine၊ web/screen renderer၊ print/export pipeline သို့မဟုတ် နောက်ပိုင်းတွင် ထပ်မံပေါ်လာမည့် host တစ်ခုခုက engine package ကို import/call လုပ်ပြီး တူညီသော score model၊ command၊ validation၊ layout နှင့် render services များကို အသုံးပြုနိုင်ရမည်။

Host module များသည် Notation Engine ၏ internal objects၊ DOM၊ SVG implementation သို့မဟုတ် layout algorithm ကို တိုက်ရိုက်မထိရ။ Host သည် versioned public API၊ immutable document snapshot၊ command result၊ layout result နှင့် render/export result များမှတစ်ဆင့်သာ ဆက်သွယ်ရမည်။

Consumer တစ်ခုချင်းစီ၏ အဓိကလိုအပ်ချက်သည် မတူနိုင်သည် — Writer သည် interactive editing နှင့် document persistence ကို အဓိကသုံးမည်၊ Video သည် time-coded score state နှင့် frame-stable rendering ကို အဓိကသုံးမည်၊ screen/web သည် responsive layout၊ hit testing နှင့် accessibility metadata ကို အဓိကသုံးမည်၊ export pipeline သည် deterministic page/output ကို အဓိကသုံးမည်။ ထိုကွာခြားချက်များကို engine core ထဲတွင် host-specific branch များဖြင့် မဖြေရှင်းဘဲ adapter contract နှင့် options ဖြင့် ခွဲခြားမည်။

အနာဂတ် consumer adapters များသည် အောက်ပါကဲ့သို့ သီးခြား layer ဖြစ်ရမည် —

```text
M Sharing Notation Engine Core
        ├── Writer adapter
        ├── Video adapter
        ├── Web/screen adapter
        ├── Print/export adapter
        └── Future host adapters
```

Engine package သည် DOM၊ browser window၊ video timeline၊ Writer document store၊ SoundFont၊ network၊ account state သို့မဟုတ် host UI ကို မလိုအပ်ဘဲ Node/server/browser worker ကဲ့သို့ environment များတွင် run နိုင်ရမည်။ Host integration ကို ယခု repository scope ထဲတွင် မရေးသေးသော်လည်း API design နှင့် test contract ကို အဲဒီ reuse များအတွက် အစကတည်းက ပြင်ဆင်ထားရမည်။

### 3.4 Final product အတွက် engine က support လုပ်ရမည့် capability များ

အဆင့်လိုက်ပြီးနောက် engine သည် အနည်းဆုံး အောက်ပါ workflow ကို enable လုပ်ရမည် —

1. Empty score ဖန်တီးခြင်း
2. Instrument/part/staff/voice များ သတ်မှတ်ခြင်း
3. Meter၊ tempo၊ key၊ clef၊ barline နှင့် measure structure ပြင်ခြင်း
4. Note/rest/chord/tuplet/tie/slur နှင့် duration များ ရေးခြင်း
5. Dynamics၊ articulation၊ ornament၊ text၊ lyric၊ rehearsal mark နှင့် expression များ ထည့်ခြင်း
6. Existing score ကို selection/command ဖြင့် ပြင်ခြင်း၊ undo/redo လုပ်ခြင်း
7. Parts နှင့် full score ကို layout လုပ်ခြင်း
8. SVG၊ print-oriented output နှင့် နောက်ပိုင်း PDF/other targets သို့ export လုပ်ခြင်း
9. MusicXML import/export ဖြင့် data exchange လုပ်ခြင်း
10. Deterministic diagnostics နှင့် validation ရရှိခြင်း

---

## 4. Architecture contract

### 4.1 Source-of-truth layers

```text
Document Model
    ↓
Edit Commands / Transactions
    ↓
Semantic Validation + Timing Resolution
    ↓
Layout Model (systems, measures, glyph placements, bounding boxes)
    ↓
Renderer (SVG first; other targets later)
    ↓
Export / Host adapter
```

Layer တစ်ခုသည် အောက် layer ၏ internal object ကို မပြင်ရ။ Immutable value object သို့မဟုတ် controlled transaction ဖြင့်သာ ပြောင်းလဲရမည်။

### 4.2 Core နှင့် consumer adapter ခွဲခြားမှု

Core သည် score semantics၊ editing၊ validation၊ timing၊ layout နှင့် renderer-neutral result များကို ပိုင်ဆိုင်မည်။ Adapter သည် host input/output ကို core contract သို့ ပြောင်းပေးမည်။ ဥပမာ Video adapter သည် timeline time ကို score snapshot/visibility options အဖြစ်ပြောင်းနိုင်သော်လည်း core ထဲတွင် video frame loop မပါရ။ Writer adapter သည် editor selection ကို core command အဖြစ်ပြောင်းနိုင်သော်လည်း core ထဲတွင် Writer document tree မပါရ။

Core API သည် synchronous deterministic operation များနှင့် explicitly controlled worker-safe operation များကို ခွဲခြားထားရမည်။ Consumer တစ်ခုက engine instance များစွာ ဖန်တီးနိုင်ပြီး global mutable state မရှိရ။ Engine version၊ style version နှင့် schema version ကို result metadata တွင် ထည့်နိုင်ရမည်။

### 4.3 Module ownership

```text
src/document/       Score document, parts, staves, measures, voices
src/music/          Pitch, duration, meter, key, tempo, rhythmic calculations
src/commands/        Validated edit commands, transactions, undo/redo contracts
src/diagnostics/     Stable diagnostic codes and source locations
src/import/          MusicXML and future format adapters
src/export/          MusicXML and future interchange adapters
src/layout/          Measure spacing, systems, pages, collision solving
src/glyphs/          M Sharing-owned notation glyph catalog and metrics
src/render/          SVG renderer and semantic output metadata
src/style/           Engraving style and user-configurable layout options
src/adapters/        Host-neutral adapter contracts; no Video/Writer implementation here
test/fixtures/       Small, owned, license-safe score fixtures
test/                Unit, property, snapshot, integration and regression tests
```

Phase စတင်သောအခါ လိုအပ်သည့် module များကိုသာ ဖန်တီးမည်။ Empty folders များကို ကြိုတင်မဖန်တီးရ။

### 4.4 Public API direction

Public API သည် implementation details မထွက်စေရ။ အနာဂတ် shape သည် အောက်ပါ concept များကို ပံ့ပိုးရမည် —

- `createScore(options)`
- `parseMusicXml(source, options)`
- `applyCommand(document, command)`
- `undo(document)` / `redo(document)`
- `layoutScore(document, options)`
- `renderSvg(layout, options)`
- `exportMusicXml(document, options)`
- `validate(document)`
- `createEngine(options)`
- `createSnapshot(document, options)`
- `getCapabilities()`
- `disposeEngine(engine)`

`createEngine` သည် host တစ်ခုအတွက် global singleton မဟုတ်ရ။ `getCapabilities` သည် consumer က engine version/feature support ကို စစ်နိုင်ရန် stable capability list ပေးရမည်။ `disposeEngine` သည် worker/resource lifecycle ကို ရှင်းလင်းနိုင်ရန် ထည့်ထားခြင်းဖြစ်သည်။ အမည်များနှင့် type အသေးစိတ်ကို Phase 1 document model အပြီးမှ lock လုပ်မည်။ API ကို implementation မစမီ test နှင့် contract documentation ဖြင့် အတည်ပြုရမည်။

---

## 5. Implementation phases

### Phase 0 — Product contract, inventory, and architecture

**ရည်ရွယ်ချက်:** Final target ကိုရှင်းလင်းပြီး engine boundary ကို သတ်မှတ်ရန်။

**Deliverables:**

- MuseScore-class capability map နှင့် M Sharing differentiator list
- originality/non-copying policy
- layer/module ownership
- public pipeline boundary
- host-independent consumer/adapter contract
- verification command
- existing code ကို keep/repair/simplify/defer အဖြစ် ဆုံးဖြတ်ထားသော record

**Current status:** Foundation scaffold complete in commit `0c73203`; this plan update re-baselines the product target. Phase 1 မစမီ ဤ plan ကို source of truth အဖြစ် အသုံးပြုမည်။

**Gate:** Product scope၊ architecture layers၊ module ownership နှင့် originality boundary မရှင်းလင်းလျှင် implementation မစရ။

Video၊ Writer၊ web/screen နှင့် export consumers များသည် core internal implementation မသိဘဲ public contract မှတစ်ဆင့် အသုံးပြုနိုင်မည့် boundary ကိုလည်း gate အဖြစ် အတည်ပြုရမည်။

### Phase 1 — Semantic music primitives and document model

**ရည်ရွယ်ချက်:** Score ကို SVG မဟုတ်ဘဲ semantic document အဖြစ် ကိုယ်စားပြုရန်။

**Status:** In progress. Semantic primitives နှင့် initial score document model ကို Phase 1A အဖြစ် တည်ဆောက်ပြီး `Notation Doc/DOC.md` တွင် verification evidence မှတ်တမ်းတင်ထားသည်။ Parser နှင့် Phase 1 gate အပြည့်အစုံ မပြီးသေးပါ။

**အဓိကလုပ်ဆောင်ရန်:**

- `Pitch`, `WrittenDuration`, `TupletRatio`, `Meter`, `KeySignature`, `Clef`, `Tempo` value objects
- `Score`, `Part`, `Staff`, `Measure`, `Voice`, `Event` model
- Note, rest, chord, grace note, tie, lyric/text anchor များ၏ semantic representation
- Stable IDs၊ ordering၊ ownership နှင့် serialization rules
- Measure duration validation နှင့် diagnostic codes
- Immutable update/clone policy

**Acceptance criteria:**

- Representative hand-authored documents များကို semantic model အဖြစ် တည်ဆောက်နိုင်ရမည်။
- Same input document သည် stable serialization ရှိရမည်။
- Invalid duration၊ duplicate ID၊ broken reference နှင့် unsupported event များကို deterministic diagnostics ဖြင့် ဖော်ပြရမည်။
- Renderer မပါဘဲ model unit tests ဖြင့် score correctness စစ်နိုင်ရမည်။

#### Phase 1G implementation checkpoint — onset-based timing validation

Phase 1F မှ ထွက်လာသော renderer-neutral `onset` metadata ကို အသုံးပြု၍ `validateScore()` သည် onset ရှိသော voice တစ်ခု၏ occupied interval ကို `onset + duration` ဖြင့် စစ်ဆေးသည်။ Legacy hand-authored events များအတွက် duration-sum validation ကို ဆက်လက်ထိန်းသိမ်းထားသည်။ Voice အတွင်း onset ပြန်နောက်ကျသွားပါက recoverable `EVENT_TIMELINE_OUT_OF_ORDER` warning ထုတ်သည်။ Regression tests နှင့် `npm run verify` (15 tests) ဖြင့် အတည်ပြုပြီးဖြစ်သည်။

နောက်တစ်ဆင့်မှာ complex divisions နှင့် tuplets အတွက် exact rational timing positions ထည့်ပြီး parser cursor recovery နှင့် measure validation တွင် အသုံးပြုရန် ဖြစ်သည်။

#### Phase 1H implementation checkpoint — exact rational timing positions

`TimingPosition` ကို normalized non-negative rational value အဖြစ် ထည့်ပြီး MusicXML measure cursor၊ `<backup>` နှင့် `<forward>` recovery ကို floating-point arithmetic မသုံးဘဲ လုပ်ဆောင်သည်။ Event များတွင် compatibility အတွက် numeric `onset` နှင့် exact source အဖြစ် `onsetPosition` နှစ်မျိုးလုံး ရှိသည်။ Parser/model tests အပါအဝင် `npm run verify` သည် 17 tests အားလုံး pass ဖြစ်သည်။

နောက်တစ်ဆင့်မှာ tuplet ratio များကို effective timing positions တွင် အသုံးပြုပြီး malformed timing sequences အတွက် bounded recovery diagnostics ထည့်ရန် ဖြစ်သည်။

#### Phase 1I implementation checkpoint — tuplet-effective timing and bounded recovery

`effectiveTimingDuration()` ဖြင့် written duration ကို `actual:normal` tuplet ratio အတိုင်း exact rational effective duration သို့ ပြောင်းပြီး MusicXML cursor advancement နှင့် exact event-end validation တွင် အသုံးပြုသည်။ Malformed/incomplete tuplet metadata များကို `INVALID_TUPLET_RATIO` warning ဖြင့် recover လုပ်ပြီး note ကို မဖျက်ပါ။ Verification တွင် tests 20 ခုလုံး pass ဖြစ်သည်။

နောက်တစ်ဆင့်မှာ malformed `<backup>`/`<forward>` sequence coverage နှင့် explicit timing diagnostics ဖြင့် Phase 1 timing gate ကို ပိတ်ရန် ဖြစ်သည်။

#### Phase 1J implementation checkpoint — bounded backup/forward recovery

`<forward>` က measure boundary ကျော်သွားပါက `TIME_CURSOR_EXCEEDS_MEASURE` diagnostic ထုတ်ပြီး exact measure end သို့ cursor clamp လုပ်သည်။ Measure start မတိုင်မီသွားသော `<backup>` ကို `NEGATIVE_TIME_CURSOR` ဖြင့် recover လုပ်ပြီး malformed/non-positive shift ကို `INVALID_TIME_SHIFT` ဖြင့် recover လုပ်သည်။ Tests 22 ခုလုံး pass ဖြစ်ပြီး Phase 1 timing gate ကို ပိတ်ထားသည်။

နောက်တစ်ဆင့်မှာ Phase 2 အဖြစ် validated edit commands နှင့် atomic transactions ကို note/rest insert, delete, replace မှ စတင်ရန် ဖြစ်သည်။

### Phase 2 — Edit commands, transactions, and history

**ရည်ရွယ်ချက်:** Editor တစ်ခုက score ကို အန္တရာယ်ကင်းစွာ ရေး/ပြင်နိုင်စေရန်။

**အဓိကလုပ်ဆောင်ရန်:**

- Insert/delete/replace note or rest
- Change pitch, duration, voice, measure, staff
- Add/remove part, staff, voice, measure
- Apply clef/key/meter/tempo/dynamics/text
- Selection-independent command input
- Precondition validation နှင့် atomic transaction
- Undo/redo history contract
- Command serialization for future persistence/collaboration

**Acceptance criteria:**

- Command တစ်ခုအောင်မြင်လျှင် valid document ထုတ်ပေးရမည်။
- မအောင်မြင်သော command သည် document ကို မပြောင်းရ။
- Apply → undo → redo သည် deterministic ဖြစ်ရမည်။
- History သည် renderer/DOM မလိုဘဲ test လုပ်နိုင်ရမည်။

#### Phase 2A implementation checkpoint — atomic event commands

`applyCommand()` ဖြင့် note/rest/chord event များအတွက် insert, delete, replace commands ကို host-independent အဖြစ် ထည့်ပြီးဖြစ်သည်။ Target lookup, duplicate-ID protection, invalid-index handling နှင့် candidate validation အားလုံး deterministic ဖြစ်သည်။ Command မအောင်မြင်ပါက original document reference ကို မပြောင်းဘဲ diagnostics ပြန်ပေးသည်။ `npm run verify` တွင် tests 27 ခုလုံး pass ဖြစ်သည်။

နောက်တစ်ဆင့်မှာ measure/staff/voice metadata commands နှင့် undo/redo history value object ထည့်ရန် ဖြစ်သည်။

#### Phase 2B implementation checkpoint — metadata commands and history

Measure metadata (`meter`, `clef`, `keySignature`, `tempo`) update command၊ staff rename command နှင့် voice label command များကို immutable validation ဖြင့် ထည့်ပြီးဖြစ်သည်။ `CommandHistory` သည် snapshot-based `createHistory()`, `applyHistoryCommand()`, `undo()`, `redo()` ကို ပေးပြီး failed command များသည် current state ကို မပြောင်းပါ။ Verification တွင် tests 30 ခုလုံး pass ဖြစ်သည်။

နောက်တစ်ဆင့်မှာ command serialization နှင့် compound transactions ကို ထည့်ပြီး edits များစွာကို history step တစ်ခုအဖြစ် atomic commit လုပ်ရန် ဖြစ်သည်။

### Phase 3 — MusicXML import/export and interchange foundation

**ရည်ရွယ်ချက်:** Existing scores နှင့် data exchange လုပ်နိုင်ရန်။

**ပထမဆုံး support လုပ်မည့် subset:**

- Score/part/staff/measure/voice
- Note, rest, chord, duration, tie
- Clef, key, time, tempo
- Basic direction, dynamics, articulation, lyric/text
- Backup/forward နှင့် basic divisions
- Stable warnings for unsupported constructs

**နောက်ပိုင်းမှ ထည့်မည့်အရာ:**

- Complex MusicXML ornament/notation details
- Layout-specific preservation
- Round-trip fidelity beyond semantic data
- Import recovery for malformed files

**Acceptance criteria:**

- Owned fixtures များကို parse → model → export လုပ်နိုင်ရမည်။
- Unsupported feature ကို silently drop မလုပ်ဘဲ diagnostic ထုတ်ရမည်။
- Import/export သည် deterministic ဖြစ်ရမည်။
- Round-trip အတွက် semantic equivalence ကို စစ်ပြီး formatting byte equality ကို မလိုအပ်ဟု သတ်မှတ်မည်။

### Phase 4 — Engraving geometry and layout engine

**ရည်ရွယ်ချက်:** Semantic score ကို readable professional notation layout အဖြစ် ပြောင်းရန်။

**အဓိကလုပ်ဆောင်ရန်:**

- Staff coordinate system နှင့် unit policy
- Clef/key/time placement
- Notehead, stem, beam, rest, accidental placement
- Measure spacing နှင့် rhythmic spacing
- Voices နှင့် collision avoidance
- Tie/slur/dynamic/text placement
- System breaking၊ page breaking၊ margins နှင့် staff groups
- Page view နှင့် continuous view အတွက် layout options
- Layout result ကို renderer မပါဘဲ inspect/test လုပ်နိုင်သော model

**Acceptance criteria:**

- Single staff၊ piano-like grand staff၊ multi-part၊ multi-voice၊ beamed notes နှင့် rests fixtures များတွင် clipping/overlap မဖြစ်ရ။
- Same document/options သည် identical layout coordinates ထုတ်ရမည်။
- Layout diagnostics သည် collision၊ unsupported glyph၊ overflow ကို ဖော်ပြရမည်။
- Layout code သည် host DOM မလိုဘဲ run နိုင်ရမည်။

### Phase 5 — M Sharing glyph catalog and SVG renderer

**ရည်ရွယ်ချက်:** ကိုယ်ပိုင် visual language ဖြင့် print/screen-ready notation output ထုတ်ရန်။

**အဓိကလုပ်ဆောင်ရန်:**

- M Sharing-owned glyph catalog and metadata
- SVG group/layer structure
- Stable element IDs and source-object references
- Text/font fallback policy
- Semantic labels and reading order hooks
- High-DPI/vector-safe output
- Page and continuous render modes
- Render snapshot and structural tests

**Acceptance criteria:**

- Same layout/options မှ reproducible SVG ထွက်ရမည်။
- Output တွင် accidental DOM mutation မလိုရ။
- SVG structure သည် source object ကို trace ပြန်နိုင်ရမည်။
- Test fixtures များတွင် clipping၊ missing glyph နှင့် invalid SVG မရှိရ။

### Phase 6 — Authoring services and editor-facing API

**ရည်ရွယ်ချက်:** Host editor/UI က engine ကို real authoring tool အဖြစ် အသုံးပြုနိုင်ရန်။

**အဓိကလုပ်ဆောင်ရန်:**

- Cursor/selection to model mapping
- Hit testing from layout geometry
- Note-entry helpers and duration entry rules
- Selection ranges across measures/voices
- Command batching and transactions
- Copy/paste semantic fragments
- Undo/redo and change notifications
- Viewport/page virtualization hooks
- Keyboard/pointer-independent engine API

**Acceptance criteria:**

- UI မပါဘဲ simulated editor workflow test လုပ်နိုင်ရမည်။
- Screen coordinate ↔ semantic object mapping deterministic ဖြစ်ရမည်။
- Large score တစ်ခုလုံး re-layout မလုပ်ဘဲ localized update လုပ်နိုင်မည့် invalidation contract ရှိရမည်။

### Phase 7 — Quality, accessibility, performance, and export hardening

**ရည်ရွယ်ချက်:** Core engine ကို production-grade quality အတွက် ပြင်ဆင်ရန်။

**အဓိကလုပ်ဆောင်ရန်:**

- Typecheck၊ lint၊ format၊ unit/integration/property tests
- Golden layout/render regression tests
- Fuzz tests for malformed input and command sequences
- Performance benchmarks for large scores
- Memory and incremental-layout measurements
- SVG accessibility metadata and reading order
- Print/export contract
- Versioned schema migration policy
- Security limits for untrusted MusicXML input

**Acceptance criteria:**

- Clean install မှ reproducible verification အောင်မြင်ရမည်။
- Regression fixture တစ်ခုချင်းစီအတွက် expected result ရှိရမည်။
- Unsupported input များသည် crash မဖြစ်ဘဲ bounded diagnostics ထုတ်ရမည်။
- Performance budget နှင့် known limitations ကို DOC.md တွင် တိတိကျကျ ဖော်ပြရမည်။

---

## 6. Feature priority

### Must-have for first usable authoring release

- Semantic score model
- Note/rest/chord/measure/voice/part editing
- Clef/key/time/meter support
- Basic beams, ties, slurs, dynamics, articulations, lyrics
- Undo/redo command history
- MusicXML import/export subset
- Deterministic layout
- SVG page/scroll rendering
- Diagnostics and validation
- Test fixtures and reproducible build

### Next release

- Tuplets and grace-note depth
- Advanced ornaments and notation marks
- Linked parts and part extraction
- Better collision solving and engraving styles
- PDF/print adapter
- Accessibility tree and screen-reader descriptions
- Incremental layout/performance optimization

### Deliberately deferred

- OMR/image-to-score recognition
- Full MusicXML round-trip preservation of every layout detail
- Automatic condensing at professional publisher level
- Production audio synthesis and SoundFont management
- Video/Writer integration
- Cloud collaboration backend
- Mobile/native host applications
- AI composition or automatic arranging

---

## 7. Test and fixture strategy

- Fixture များကို M Sharing ကိုယ်တိုင်ရေးသားထားသော public-domain-safe minimal files များဖြင့် စတင်မည်။
- Fixture တစ်ခုချင်းစီတွင် ရည်ရွယ်ချက်၊ ပါဝင်သော notation feature နှင့် expected semantic/layout result ကို မှတ်တမ်းတင်မည်။
- Unit tests သည် value objects၊ validation၊ commands နှင့် layout primitives ကို စစ်မည်။
- Integration tests သည် parse → model → command → layout → render flow ကို စစ်မည်။
- Snapshot/golden tests သည် exact SVG string တစ်ခုတည်းကို မလိုက်ဘဲ canonical structure၊ geometry နှင့် diagnostics ကို စစ်မည်။
- Property tests သည် valid duration၊ command reversibility၊ deterministic serialization နှင့် no-crash guarantees ကို စစ်မည်။
- External score files အသုံးပြုရန်လိုပါက provenance/license ကို DOC.md တွင် မဖြစ်မနေ မှတ်တမ်းတင်မည်။

---

## 8. Existing code decision policy

အရင်က ဖျက်ပြီး clean restart လုပ်ထားသော Notation Engine code သည် Git history တွင်သာ recoverable ဖြစ်သည်။ အသစ်တည်ဆောက်ရာတွင် —

- **Keep:** ဒီ plan နှင့် ကိုက်ညီပြီး ownership/behavior tests ရှိသော idea သာ ပြန်ယူမည်။
- **Repair:** သီးခြား module များကို အလွယ်တကူ ပြန်အသုံးချနိုင်ပြီး provenance/contract ရှင်းလင်းလျှင် ပြင်သုံးမည်။
- **Simplify/refactor:** မလိုအပ်သော abstraction၊ duplicate path နှင့် host coupling များကို လျှော့မည်။
- **Defer:** MuseScore-class feature ဖြစ်သော်လည်း current phase gate မလိုအပ်သေးလျှင် backlog သို့ ရွှေ့မည်။
- **Remove:** dependency/caller/API/test evidence စစ်ပြီး rationale ကို DOC.md တွင် မှတ်တမ်းတင်ပြီးမှသာ ဖယ်ရှားမည်။

---

## 9. Phase workflow and documentation rule

တစ်ကြိမ်လျှင် phase တစ်ခုသာ လုပ်မည်။ Phase တစ်ခုစီအတွက် အောက်ပါအစဉ်အတိုင်း လုပ်ရမည် —

1. PLAN.md တွင် phase scope၊ output၊ acceptance criteria နှင့် status ကို အတည်ပြုရန်။
2. သက်ဆိုင်ရာ Notation Engine files များကိုသာ ပြင်ရန်။
3. Tests/verification commands ကို run ရန်။
4. Gate ကို actual command output နှင့် fixture evidence အပေါ် အခြေခံ၍ ဆုံးဖြတ်ရန်။
5. `Website/Notation/Notation Doc/DOC.md` တွင် phase၊ date၊ changed files၊ decisions၊ commands၊ results၊ limitations နှင့် next step ကို ချက်ချင်းမှတ်တမ်းတင်ရန်။
6. DOC.md evidence မရှိလျှင် PLAN.md တွင် phase ကို complete မသတ်မှတ်ရ။
7. Gate မအောင်မြင်လျှင် နောက် phase သို့ မရွှေ့ဘဲ အဲဒီ phase ကိုသာ ပြန်ပြင်ရန်။

---

## 10. Overall definition of done

M Sharing Notation Engine ကို first usable authoring release အဖြစ် သတ်မှတ်ရန် —

- User workflow အတွက် semantic score create/edit/save/import/export path ရှိရမည်။
- Video၊ Writer၊ web/screen နှင့် export host များသည် core ကို independent package/runtime အဖြစ် ခေါ်သုံးနိုင်ရမည်။
- Basic professional notation ကို stable layout နှင့် SVG output အဖြစ် ထုတ်နိုင်ရမည်။
- Edit commands၊ undo/redo၊ validation နှင့် diagnostics ရှိရမည်။
- MusicXML subset import/export သည် documented limitation နှင့်အတူ reproducible ဖြစ်ရမည်။
- M Sharing-owned glyph/style/output structure သာ အသုံးပြုရမည်။
- Clean install မှ typecheck၊ tests၊ build နှင့် render verification အောင်မြင်ရမည်။
- No-copy policy နှင့် asset/code provenance ကို စစ်ဆေးပြီး documentation ပြည့်စုံရမည်။
- Known limitations၊ performance budget နှင့် post-release backlog ကို DOC.md တွင် မှတ်တမ်းတင်ပြီးမှသာ release gate ဖြတ်ရမည်။
