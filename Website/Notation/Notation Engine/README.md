# M Sharing Notation Engine

ဤ folder သည် M Sharing ၏ ကိုယ်ပိုင် Notation Engine ၏ တစ်ခုတည်းသော source root ဖြစ်သည်။ TypeScript source၊ public API နှင့် engine tests များအားလုံးသည် `Website/Notation/Notation Engine/` အောက်တွင်သာ ရှိသည်။

Web သည် engine ကို သီးခြား source copy အဖြစ် မထိန်းသိမ်းပါ။ `npm run build` သည် canonical `dist/index.js` မှ browser အတွက် `Website/Web/Web/notation-engine.js` single bundle ကို အလိုအလျောက်ထုတ်ပေးသည်။ ထို file သည် generated artifact ဖြစ်ပြီး လက်ဖြင့်ပြင်ဆင်ရမည်မဟုတ်ပါ။

လက်ရှိ implementation ကို အစမှ ပြန်တည်ဆောက်မည်။ လုပ်ဆောင်ရမည့် scope၊ phase gates နှင့် definition of done ကို [Notation Plan](../Notation%20Plan/NOTATION%20PLAN.md) တွင် ထိန်းသိမ်းထားသည်။

Core v1 တွင် MusicXML parser foundation၊ instrument-neutral score model၊ geometry/layout၊ SVG renderer၊ public API နှင့် reproducible verification ကို အဆင့်လိုက် တည်ဆောက်မည်။

Format Phase A/B/C/D/F တွင် canonical format registry၊ content-based detection၊ bounded ZIP/XML safety preflight နှင့် public `detectMusicFormat` / `importMusic` / `exportMusic` API များကို ထည့်သွင်းထားသည်။ Import adapter အမှန်တကယ်ရှိသည်မှာ plain MusicXML score-partwise subset၊ bounded `.mxl` rootfile import subset၊ sanitized `.mscx` structural/voice foundation၊ exactly-one-score `.mscz` package import subset၊ bounded MIDI pitched-note event import subset နှင့် bounded MEI/ABC import subsets ဖြစ်သည်။ MSCX တွင် bounded tuplet groups ကိုလည်း rational timing ဖြင့် ထိန်းသိမ်းထားသည်။ MIDI တွင် PPQ, tempo နှင့် pitched note duration များကိုသာ event-timing semantics အဖြစ် map လုပ်ပြီး percussion/controller/program/quantization/page-engraving semantics များ မပါဝင်သေးပါ။ MEI/ABC တွင် score/staff/layer သို့မဟုတ် single-tune headers၊ notes/rests/chords၊ durations၊ ties/slurs/beams/tuplets၊ lyrics/dynamics နှင့် tempo/repeats စသည့် bounded subset ကိုသာ map လုပ်ပြီး export မပါဝင်သေးပါ။ LilyPond, Guitar Pro, Capella နှင့် PDF/image/audio/video များကို adapter support ဟု မဆိုလိုပါ။ `.mxl`/`.mscx`/`.mscz` export၊ package metadata/resources၊ MuseScore playback/layout features၊ lyrics/dynamics/repeats/tablature နှင့် broader version compatibility များသည် မထောက်ပံ့သေးပါ။ အသေးစိတ်နှင့် ကန့်သတ်ချက်များကို [Notation Doc](../Notation%20Doc/DOC.md) နှင့် [Notation Plan](../Notation%20Plan/NOTATION%20PLAN.md) တွင် ဖော်ပြထားသည်။
Rendering သည် pinned Bravura 1.482 ၏ SMuFL metrics ကို တိုက်ရိုက် အသုံးချသည်။ Notehead တစ်ခုချင်းစီသည် ကိုယ်ပိုင် glyph bBox နှင့် stem anchor ကို သုံးပြီး (normal, x, diamond, triangle, inverted triangle, square/rectangle, slash, circle-x, circled, slashed, back-slashed, plus, cluster, arrow up/down, harmonic→diamond, shape-note do/re/mi/fa/fa up/so/la/ti, none)၊ rest နှင့် accidental များလည်း ကိုယ်ပိုင် glyph metrics အတိုင်း ဆွဲသည်။ MusicXML `<notehead>` (filled attribute အပါ)၊ MEI `head.shape`/`head.fill` နှင့် MuseScore `<headType>` တို့မှ notehead ပုံစံနှင့် fill ကို ဖတ်နိုင်သည်။ Microtonal accidental (0.5, -0.5, 1.5, -1.5, 2.5, -2.5) များအတွက် Stein/Zimmermann နှင့် five-quarter-tone SMuFL glyph များ ပါဝင်ပြီး chord အတွင်း accidental များကို column အလိုက် ခွဲထားသည်။ Dotted note/rest တစ်ခုစီသည် ကိုယ်ပိုင် dot အရေအတွက် (quadruple dot အထိ) ကို ဆွဲပြီး spacing မှာ dot အကျယ်ကို ချန်ထားသည်။ Whole/breve/longa/maxima notehead များသည် stem မဆွဲဘဲ၊ breve အတွက် `noteheadDoubleWhole` နှင့် shape-specific `...DoubleWhole` glyph များ၊ longa/maxima အတွက် `mensuralNoteheadLongaWhite`/`mensuralNoteheadMaximaWhite` ကို သုံးသည်။ Breve rest သည် `restDoubleWhole` ကို သုံးပြီး dotted breve သည် dot ကို ထိန်းထားသည်။ Unpitched percussion head များလည်း ကိုယ့် shape ရဲ့ metrics ကို သုံးသည်။ Dynamic, hairpin, grace slash, segno/coda, snap-pizzicato နှင့် articulation များကို Bravura SMuFL glyph ဖြင့် ဆွဲသည်။ Tie/slur/beam/stem/staff line တို့သည် geometry ဖြစ်ပြီး၊ tie/slur ကို SMuFL ၏ endpoint/midpoint thickness ဖြင့် tapered lens အဖြစ် ဆွဲသည်။ Horizontal spacing သည် onset တစ်ခုချင်းစီ၏ glyph အကျယ်၊ dot နှင့် accidental ကို ဦးစွာ ချန်ထားပြီး ကျန်နေရာကို `0.6` power law အတိုင်း ခွဲဝေသည်။

Import/export result များသည် source-located full `diagnostics` array ကို ထိန်းသိမ်းထားပြီး host တွေအတွက် deterministic `diagnosticSummary` (`byCode`, `byCategory`, error/warning counts နှင့် truncation state) ကိုလည်း ပေးသည်။ Summary သည် diagnostics ကို အစားမထိုးဘဲ preview/UI aggregation အတွက်သာ ဖြစ်သည်။

## လုပ်ဆောင်ချက် စစ်ဆေးခြင်း

Node.js 20+ နှင့် npm ကို အသုံးပြုပါ။

```sh
npm ci --ignore-scripts
npm run verify
npm run benchmark
```

`verify` သည် strict TypeScript check၊ format policy စစ်ဆေးမှု၊ test suite နှင့် private package အဖြစ် ထုတ်ပိုးနိုင်မှု/API compatibility စစ်ဆေးမှုများကို လုပ်ဆောင်သည်။ `benchmark` သည် representative synthetic score 100/1,000/5,000 event များအတွက် parse → engrave → layout → SVG pipeline နှင့် full relayout ကို တိုင်းတာသည်။ Benchmarks များသည် CI အတွင်း hardware-independent pass/fail gate မဟုတ်ဘဲ DOC.md တွင် သတ်မှတ်ထားသော reference environment ပေါ်က performance budget များနှင့် နှိုင်းယှဉ်ရန်ဖြစ်သည်။

`release:check` သည် package boundary ကိုစစ်ဆေးပြီး Web runtime test သည် browser bundle တစ်ခုတည်းက canonical engine build မှန်ကန်စွာ ဆင်းသက်ကြောင်းနှင့် အဟောင်း duplicate module directory မရှိကြောင်း စစ်ဆေးသည်။

Engine သည် လက်ရှိတွင် private ဖြစ်သည်။ `release:check` သည် publish မလုပ်ဘဲ local tarball preview ဖြင့် public runtime/type entry points နှင့် package contents ကိုစစ်ဆေးသည်။ SVG သည် vector, self-contained, aspect-ratio ထိန်းသိမ်းသည့် print input ဖြစ်ပြီး PDF generation သို့မဟုတ် printer/color-management fidelity ကို မဆိုလိုပါ။ Accessibility သည် SVG အမည်/ဖော်ပြချက်နှင့် DOM reading order အတွက်ဖြစ်ပြီး full semantic music-score narration သို့မဟုတ် screen-reader note-by-note navigation ကို မဆိုလိုပါ။
