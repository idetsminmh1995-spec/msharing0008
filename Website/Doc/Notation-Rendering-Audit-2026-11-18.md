# Notation Rendering Audit — 2026-11-18

**Repo:** `idetsminmh1995-spec/msharing0008`
**Branch / HEAD:** `feat/guitar-video-adapter` / `8140a37`
**Scope:** `Website/Notation/Notation Engine` — ရှိပြီးသား rendering အမှားများကို ရှာဖွေ/တိုင်းတာ စစ်ဆေးပြီး R1–R8 အားလုံး ပြင်ဆင်ခြင်း။

---

## စစ်ဆေးပုံ နည်းလမ်း

- `dist/notation-engine.js` ကို Node `vm` ထဲ load ပြီး `NotationEngine.renderFromMusicXml()` ကို တိုက်ရိုက် ခေါ်သည်။
- Glyph တစ်ခုချင်း၏ တကယ့် ink box ကို `src/glyphs/data/glyphnames.json` → `getGlyph()` ၏ `bBox`（`bBoxSW`/`bBoxNE`）မှ ယူသည်။
- SVG ထဲက `<text x y>` နှင့် `<line x1 y1 x2 y2>` များကို ဖတ်ပြီး ink box ပြန်တွက်ကာ တစ်ခုနှင့်တစ်ခု ထပ်မှု (overlap) ကို staff space ဖြင့် တိုင်းသည်။
- Fixture အားလုံး (`test/fixtures/musicxml`, `test/fixtures/cross-software`) ကို အလိုအလျောက် ဖြတ်၍ စစ်သည်။
- Probe scripts များသည် ယာယီသာ ဖြစ်သည်။ စစ်ပြီးချိန်တွင် အားလုံး ဖျက်ပြီးဖြစ်သည် — working tree clean။

**Baseline test:** `npm test` → `tests 1561 / pass 1561 / fail 0`（duration ~113s）。ထို့ကြောင် အောက်ပါ အမှားများကို လက်ရှိ test များ မဖမ်းမိပါ။

---

## တွေ့ရှိချက် (ပြင်းထန်မှု အစဉ်လိုက်)

### R1 — System break ဖြတ်သော tie သည် notehead နေရာတွင် မရောက် (အမှား အကြီးဆုံး)

**သက်သေ:** ၆ စနစ်၊ whole note တစ်ခုတည်း tie ဆက်ထားသော score တွင် tie အပိုင်း ၇ ခု ထွက်သည်။ ၎င်းတို့အနက် ၄ ခုသည် **မည့်သည့် notehead ၏ y နှင့်မျှ မကိုက်ညီ**။

| ဥပမာ | notehead y များ | tie အပိုင်း y | ကွာဟမှု |
|---|---|---|---|
| C6 | 5 / 21 / 47 | 11, 27, 53 | ၆ space နိမ့် |
| B4 | 9 / 25 / 51 | 11, 27, 53 | ၂ space နိမ့် |
| C4 | 12 / 28 / 54 | 11, 27, 53 | ၁ space မြင့်/နိမ့် မတူ |
| A2 | 16.5 / 32.5 / 58.5 | 11, 27, 53 | ၅.၅ space မြင့် |

**အကြောင်းရင်း:** `src/render-from-musicxml.ts` ~6504 ၏ cross-system tie ခေါ်ဆိုမှုတွင် y ကို `yFor` တစ်ခုတည်းကသာ ပေးသည် —

```ts
(s) => eventCtx.measureBottomY + ((systemBounds.get(s)?.y ?? 0) - stopSystemY)
```

ဤဖော်မြူလာသည် **စနစ်၏ အောက်ဆုံး staff line** ကို အခြေခံသည်။ မှတ်စု၏ ကိုယ်ပိုင် staff position（`pendingTie.y` ထဲ ပါပြီးသား）ကို လုံးဝ မထည့်တွက်ပါ။ ထို့ကြောင့် tie ကို notehead အမြင့်တွင် မဟုတ်ဘဲ staff အောက်ခြေတွင် ဆွဲသည်။ C6 ကဲ့သို့ အမြင့်မှတ်စုတွင် ၆ space အထိ လွဲသည်။

**မှတ်ချက်:** `pendingTie.y` သည် start system အတွင်း absolute y ဖြစ်သည်။ မှန်ကန်စေရန် `position = pendingTie.y − startSystemMeasureBottom` ကို တွက်ပြီး `yFor(s) = measureBottom(s) + position` ဖြစ်ရမည်။ ယခု ကုဒ်တွင် `position` လုံးဝ ပါဝင်ခြင်း မရှိ။

စနစ်တစ်ခုတည်း tie များ (tie-across-measure, tie-dot-staff, tied-note, musescore-grand-staff, musescore-piano-defaults) မှာမူ notehead y နှင့် တိတိကျကျ ကိုက်ညီသည် — ထို့ကြောင့် ဤအမှားသည် **cross-system လမ်းကြောင်းတွင်သာ** ရှိသည်။

### R2 — Beam အုပ်စုအတွင်း tie လုံးဝ ပျောက်၊ diagnostic လည်း မထုတ်

**သက်သေ:**

| အခြေအနေ | tie curve ထွက် | diagnostic |
|---|---|---|
| beamed eighth ၂ ခု tie | **0** | (မရှိ) |
| quarter ၂ ခု tie | 1 | (မရှိ) |
| `musescore-piano-defaults.musicxml` | tie start ၃၊ ဆွဲသည် ၂ → **၁ ခု ပျောက်** | (မရှိ) |

**အကြောင်းရင်း:** `src/render-from-musicxml.ts` ~6340-6344 — beamed group ကို ရောက်တိုင်း

```ts
pendingTiesByVoiceAndStaff.delete(tieKey);
```

ဟု ဖျက်ပစ်သည်။ ကုဒ်ထဲက မှတ်ချက်က "Beam-group anchors currently do not expose member tie geometry" ဟု ဝန်ခံထားသည်။ သို့သော် အသုံးပြုသူအတွက် tie ကို တိတ်ဆိတ်စွာ ပျောက်စေပြီး **diagnostic တစ်ခုမှ မထုတ်** — ထို့ကြောင့် ပျောက်နေမှန်း သိရန် နည်းလမ်း မရှိ။ Repo ကိုယ်တိုင်၏ MuseScore export fixture ထဲတွင် ၁ ခု ပျောက်နေသည်။

### R3 — Ledger line သည် notehead ၏ ဘယ်ဘက်သာ ရှည်၊ ညာဘက်တွင် ink ထဲ ဝင်သည်

`renderLedgerLines()`（`src/render/ledger-line.ts`）သည် notehead ၏ **origin x** ကို အလယ်ဟု ယူပြီး `x ± width/2 ± extension` ဆွဲသည်။ သို့သော် SMuFL notehead များ၏ `bBoxSW[0] = 0` — ဆိုလိုသည်မှာ origin သည် **ink ၏ ဘယ်ဘက်အစွန်း**၊ အလယ် မဟုတ်။

| notehead | ink x | ledger line x | ဘယ်ဘက် ရှည် | ညာဘက် |
|---|---|---|---|---|
| whole | 6.00..7.69 | 4.76..7.24 | +1.24 | **−0.44（ink ထဲ ဝင်）** |
| half | 6.00..7.18 | 5.01..6.99 | +0.99 | **−0.19（ink ထဲ ဝင်）** |
| quarter | 6.00..7.18 | 5.01..6.99 | +0.99 | **−0.19（ink ထဲ ဝင်）** |

Fixture အားလုံးရှိ ledger line **၃၈ ခုလုံး** ဤပုံစံ မညီမျှမှုဖြင့် ထွက်နေသည်（`ledger-line.test.js` က y နှင့် အရေအတွက်သာ စစ်သည်၊ x symmetry ကို မစစ်）။

### R4 — Tuplet နံပါတ်သည် beam / rest ပေါ် ထပ်

**သက်သေ:**

- Up-stem beamed triplet (E4-F4-G4): `tuplet3` ink y 3.70..5.23၊ beam ink y 3.25..4.75 → **1.05 space ထပ်**။
- Committed fixture `slur-tuplet.musicxml` measure 2: `tuplet3` (x 25.74..26.93, y 6.30..7.83) သည် `rest8th` (x 25.70..26.69, y 5.30..7.00) ပေါ် **0.95 × 0.70 space ထပ်**။ ထို fixture အတွက် snapshot test ရှိပြီးသား ဖြစ်သည်။

**အကြောင်းရင်း:** ~3373 တွင်

```ts
const y = side === 'above'
  ? Math.min(...anchors.map(a => a.topPosition)) - TUPLET_GAP
  : Math.max(...anchors.map(a => a.bottomPosition)) + TUPLET_GAP;
```

`TUPLET_GAP = 1.8` ကို stem tip/anchor မှ တိုင်းသည်။ သို့သော် `renderTupletNumber()` က ထို y ကို **glyph baseline** အဖြစ် သုံးသည်၊ `tuplet3` ၏ ink သည် baseline အထက် **1.5 space** အထိ မြင့်သည်။ ထို့ကြောင့် ကွာဟ 1.8 ထဲမှ 1.5 ကို glyph ကိုယ်တိုင် ပြန်ကျော်လွန်သွားသည်။ beam ၏ အထူ (0.5) ကိုလည်း မတွက်ထည့်ပါ။

### R5 — Fermata ၏ `placement="below"` ကို လျစ်လျူရှု

`src/parser/musicxml/notations.ts` ~173-190 တွင် fermata ဦးတည်ချက်ကို **`type` attribute ကသာ** ဆုံးဖြတ်သည်။ MusicXML တွင် `placement` က ဦးတည်ချက်၊ `type` က ပုံသဏ္ဌာန်（upright/inverted）။

| XML | ထွက်လာ |
|---|---|
| `<fermata/>` | `fermataAbove` ✓ |
| `<fermata placement="below"/>` | `fermataAbove` ✗ |
| `<fermata type="inverted"/>` | `fermataBelow` ✓ |
| `<fermata type="inverted" placement="below"/>` | `fermataBelow` ✓（type ကြောင့် မှန်နေခြင်း） |

ထို့ကြောင့် spec-conformant ဖိုင်（placement="below", type မပါ）တွင် fermata သည် staff ၏ မှားသော ဘက်တွင် ရောက်သည်။

### R6 — Articulation / ornament mark များသည် ink ဖြင့် ဗဟိုမချိ

`renderNoteMarks()` ၏ `place()`（~1752）သည် note ၏ x ကို glyph origin အဖြစ် တိုက်ရိုက် သုံးသည်။ `articStaccato`/`articMarcato`/`origament` အားလုံး၏ `bBoxSW[0] ≈ 0` ဖြစ်သောကြောင့် ink တစ်ခုလုံး origin ၏ ညာဘက်တွင် ရောက်ပြီး mark သည် ဘယ်ဘက်သို့ လွဲသည်။

| mark | mark ink center | notehead ink center | ကွာဟ |
|---|---|---|---|
| staccato | 6.168 | 6.844 | **−0.676 sp** |
| marcato | 6.468 | 6.844 | −0.376 sp |
| accent | 6.678 | 6.844 | −0.166 sp |
| trill | 7.042 | 6.844 | +0.198 sp |
| fermata | 7.216 | 6.844 | +0.372 sp |

`bravura_metadata.json` တွင် articulation/ornament များအတွက် `opticalCenter` မရှိပါ（dynamic များတွင်သာ ရှိသည်）။ ထို့ကြောင့် ink center `(bBoxSW[0] + bBoxNE[0]) / 2` ဖြင့် ချိန်ညှိရန် လိုအပ်မည်။

### R7 — Grace note နှစ်ခုသည် x တစ်ခုတည်းတွင် ထပ်

Committed fixture `v2-elements.musicxml` တွင် grace note ၂ ခု（acciaccatura + appoggiatura）ရှိသည်။ နှစ်ခုလုံး **x = 9.5** တွင် ဆွဲပြီး **0.78 × 1.94 space ထပ်**သည်။

`MusicXML-Support.md` က "grace notes render without advancing the cursor" ဟု မှတ်တမ်းတင်ထားသည်（documented behavior）။ သို့သော် grace နှစ်ခုအထက် ရှိသော ဂီတတွင် အမြင်အားဖြင့် ဖတ်၍ မရနိုင်ပါ။

**ပြင်ဆင်ပြီး ✓** — `applyGraceRunOffsets()` အသစ်ဖြင့် grace run တစ်ခုကို ၎င်း၏ မူလ tick（principal note ၏ tick）မှ ဘယ်ဘက်သို့ `GRACE_NOTE_STEP` စီ ခွဲချသည်။ ထို နေရာလွတ်ကို spacing pass က `leadingByStaff` ဖြင့် ကြိုတင် သိမ်းထားသည်（grace ၁ ခုလျှင် `GRACE_NOTE_STEP`၊ glyph ink width + 0.4 gap၊ font မှ တွက်）。`GRACE_NOTE_STEP` ကို `graceNoteAcciaccaturaStemUp`/`AppoggiaturaStemUp` ၏ `bBoxNE[0]`（1.428/1.292 → 1.428）မှ ရယူသည်။

| ကွက်လပ် | မပြင် | ပြင်ပြီး |
|---|---|---|
| နှစ်ခုလုံး x | 9.5 / 9.5（ထပ် 0.78） | **7.53 / 9.358**（ကွာဟ 1.828 = ink 1.428 + gap 0.4） |
| grace ၂ ခု ink | 9.5..10.928 / 9.5..10.792 | 7.53..8.958 / 9.358..10.65 — **ထပ်မှု 0.000**（ကွာ 0.4） |
| principal notehead | 9.5（grace နှင့် ထပ်） | 11.186（grace ညာစွန်း 10.65 မှ 0.536 ကွာ） |

grace run သည် measure ၏ ပထမဆုံး attack ဖြစ်ပါက `firstAttackLeading` တွင်လည်း ထည့်တွက်ပြီး（arpeggio ၏ နည်းလမ်းအတိုင်း）run သည် clef/key/time header ထဲ မဝင်စေရန် ရွှေ့ထားသည်။

### R8 — Dynamic နှင့် hairpin ထပ်

`dynamics-hairpin.musicxml`（snapshot test ရှိ）တွင် —

- `mf` glyph ink x 5.92..9.27၊ y 8.78..11.16
- crescendo ကျဉ်းသော အစွန်း x = 6၊ y = 10.5

hairpin ၏ ကျဉ်းသောအစွန်းသည် `mf` စာလုံး၏ **ink အတွင်း** တည့်တည့် ဝင်နေသည်။ wedge span ၏ startX ကို dynamic glyph ၏ အကျယ်အတွက် နေရာ မချန်ဘဲ အသုံးပြုထားသည်။

**ပြင်ဆင်ပြီး ✓** — wedge span တည်ဆောက်စဉ် `clearOfDynamics()` ကို ဖြတ်သည်။ ၎င်းသည် တူညီသော staff/side ရှိ dynamic တစ်ခု၏ **တကယ့် ink box**（glyph `bBoxSW[0]`..`bBoxNE[0]`၊ glyph အများစုပါက တစ်ခုချင်း ပေါင်း）ကို တွက်ပြီး ကျဉ်းအစွန်းကို ညာဘက်၊ ကျယ်အစွန်းကို ဘယ်ဘက်သို့ `DYNAMIC_TO_HAIRPIN_GAP`（0.5）ဖြင့် ရွှေ့သည်။ အစွန်း တစ်ခုသည် dynamic ink ထဲ ဝင်မှသာ ရွှေ့သည် — မဝင်ပါက ကိုယ်ပိုင် x အတိုင်း ကျန်သည်။

| တိုင်းတာ | မပြင် | ပြင်ပြီး |
|---|---|---|
| ကျဉ်းအစွန်း x | 6.0（`mf` ink 5.92..9.272 ထဲ） | **9.772**（= 9.272 + 0.5） |
| ကျယ်အစွန်း x | 22.25（`ff` ink 21.71..24.69 ထဲ） | **21.21**（= 21.71 − 0.5） |
| ထပ်မှု | နှစ်ဖက်လုံး ink ထဲ 3.27 sp | **0.000** |

---

## စစ်ပြီး မှန်ကန်ကြောင်း တွေ့ရသည်（bug မဟုတ်）

- **စနစ်တစ်ခုတည်း tie** — endpoint x သည် start head ၏ ink ညာစွန်းနှင့်၊ y သည် notehead y နှင့် တိတိကျကျ ကိုက်သည်။
- **Chord tremolo** — `tremolo1..3` သည် origin ကို ဗဟိုချ၍ stem ပေါ် တိတိကျကျ ရောက်သည်（up-stem x 7.18 နှင့် ink 6.58..7.78 centre 7.18၊ down-stem x 6.00 နှင့် ink 5.40..6.60 centre 6.00）。
- **Chord stem** သည် chord ၏ အပြင်ဘက် notehead မှ မှန်ကန်စွာ စသည်。
- **Arpeggio** squiggle သည် chord ၏ ဘယ်ဘက်တွင် ရှိသည်。သို့သော် clearance သည် **1.48 space** ဖြစ်ပြီး ပုံမှန်（~0.5–0.75）ထက် ကျယ်သည် — bug ဟု မဆိုနိုင်သေးပါ၊ လိုအပ်ချက်နှင့် တိုက်စစ်ရန် လိုသည်။
- **Time signature digit** ၂ ခု သည် 0.032 space သာ ထိသည်（Bravura ၏ ဒီဇိုင်းအတိုင်း၊ လက်ခံနိုင်သည်）။
- **Dynamic glyph** များ（p/f/pp/ff/mp/mf）အားလုံး မှန်ကန်စွာ ထွက်သည်၊ diagnostic မရှိ။

---

## ပြင်ဆင်ပြီး — R1 မှ R6 အထိ ပြန်စစ်ချက်

| # | ပြင်ဆင်ချက် | ပြန်စစ်ရလဒ် |
|---|---|---|
| R1 | cross-system tie ၏ `yFor` တွင် `tiePosition = pendingTie.y − startSystemMeasureBottom` ကို ပြန်တွက်ပြီး စနစ်တစ်ခုချင်းစီ၏ `measureBottom` ပေါ် ပြန်တင် | C6 tie y = 5/21/47 ↔ notehead y 5/21/47 ✅ |
| R2 | beamed group အတွင်း member tie ကို `groupAnchors`/`groupXs` ဖြင့် ဆွဲ；`pendingTiesByVoiceAndStaff.delete()` ကို ဖျက် | `musescore-piano-defaults`: xmlStart=3၊ ဆွဲသည် **3**（+slur 1 = filled path 4）✅ |
| R3 | `renderLedgerLines()` သို့ `noteheadWidth` အစား `inkLeft`/`inkRight` ပေးပို့ | quarter ink 6.00..7.18၊ ledger 5.60..7.58 → ဘယ်/ညာ 0.40/0.40 ညီ ✅ |
| R4 | `TUPLET_GAP` ကို beam ၏ အပြင်အစွန်း + glyph ascent/descent ဖြင့် တွက် | digit↔beam အနည်းဆုံး ကွာဟ 1.80 sp၊ glyph ထပ်မှု မရှိ（fixture အပါ）✅ |
| R5 | `<fermata>` တွင် `placement` ကို ဦးစားပေး ဖတ်；မသိသော placement အတွက် `UNSUPPORTED_FERMATA_PLACEMENT` | `placement="below"` → `fermataBelow` ✅ |
| R6 | mark ကို notehead ၏ ink centre ပေါ် ဗဟိုချ | staccato/marcato/accent/trill/fermata delta **0.000** ✅ |

R2 ၏ ရှေးဟောင်း ရလဒ် "drawn=2" သည် tie ၃ ခုအတွက် ၁ ခု လျော့နေခြင်း ဖြစ်သည်（ပျောက်နေသည်မှာ m5 voice 1 ၏ beamed F4 tie）။ ယခု drawn=3 သည် xmlStart နှင့် တိတိကျကျ ကိုက်ညီပြီး **ပိုလျှံ tie မရှိ**။

Snapshot ၈ ခု ပြောင်းသည်（ledger x ၄ ခု၊ mark x ၁ ခု၊ tuplet y ၁ ခု၊ ကျန် ၂ ခု）。အားလုံး အထက်ပါ ပြင်ဆင်ချက်များ၏ တိုက်ရိုက် အကျိုးဆက် ဖြစ်သည်။

## မပြင်ရသေးသည်

- မရှိပါ — R1 မှ R8 အထိ အားလုံး ပြင်ပြီး။

---

## အခြေအနေ

- **R1–R8 အားလုံး ပြင်ပြီး။**
- `npm test` → **1570 tests / 1570 pass / 0 fail**；`typecheck`၊ `lint`၊ `format:check`၊ `docs:check`၊ `fixtures:check` အားလုံး အောင် ✅
- Test အသစ် ၂ ခု — `grace-note.test.js`: grace run ခွဲချမှု（ink မထပ်ကြောင်း တိုက်ရိုက် တိုင်း）；`dynamics-hairpin-wiring.test.js`: wedge အစွန်း ၂ ခုလုံး dynamic ink နှင့် မထပ်ကြောင်း။
- ရှိပြီးသား assertion ၁ ခု（`Math.abs(hairpin.wideX − ff.x) < 1e-9`）သည် bug ကို ကိုယ်တိုင် encode ထားခဲ့သည် — ယခု "ff မတိုင်မီ ရပ်" ဟု ပြင်ထားသည်။
- `Website/Plan/README.md` ကို မထိပါ။ Probe scripts အားလုံး ဖျက်ပြီး；work log သည် ဤဖိုင် ဖြစ်သည်။
