# M Sharing Notation Engine — Core v1 Plan

**Status:** New foundation plan
**Scope date:** 2026-12-02

## 1. ရည်ရွယ်ချက်

M Sharing အတွက် ကိုယ်ပိုင်၊ ရိုးရှင်းပြီး စမ်းသပ်အတည်ပြုနိုင်သော **Notation Engine** ကို တည်ဆောက်မည်။ Engine သည် MusicXML score data ကို ဖတ်ပြီး instrument-neutral score model၊ layout နှင့် SVG notation output ကို ပေးနိုင်ရမည်။

## 2. လက်ရှိ scope

ယခုအဆင့်တွင် `Website/Notation/Notation Engine/` နှင့် ၎င်း၏ တိုက်ရိုက်သက်ဆိုင်သော source, tests, fixtures, build files နှင့် documentation သာ လုပ်ဆောင်မည်။ အခြား Website modules၊ Writer Engine၊ Video Engine၊ Sound Engine၊ host UI နှင့် advanced product features များကို နောက်ပိုင်းအဆင့်အတွက် ချန်ထားမည်။

## 3. ရှိပြီးသားအရာများကို ကိုင်တွယ်မည့်မူ

- ရှိပြီးသား code၊ tests၊ fixtures နှင့် design ideas များကို အလိုအလျောက် မှန်ကန်သည်ဟုလည်း မယူဆ၊ အလိုအလျောက် ဖျက်လည်း မဖျက်။
- ပြန်လည်တည်ဆောက်ရာတွင် လိုအပ်သောအရာကို **keep**, **repair**, **simplify/refactor**, **defer** ဟူ၍ အထောက်အထားဖြင့် ခွဲမည်။
- ဖယ်ရှားမှုသည် dependency, caller, public API နှင့် test evidence စစ်ဆေးပြီးမှသာ လုပ်မည်။ ဖယ်ရှားရသည့်အကြောင်းရင်းကို မှတ်တမ်းတင်မည်။
- Core v1 scope ပြင်ပအရာများကို implementation ထဲ မဆွဲသွင်းရ။

## 4. Core v1 အဆင့်များ

### Phase 0 — Inventory နှင့် architecture decision

- လိုအပ်သော input/output boundary ကို သတ်မှတ်ရန်။
- Minimal module map နှင့် public API ကို သတ်မှတ်ရန်။
- Existing code ကို keep/repair/refactor/defer အဖြစ် စာရင်းပြုရန်။
- Test command နှင့် definition of done ကို သတ်မှတ်ရန်။

**Gate:** scope၊ API boundary နှင့် module ownership ရှင်းလင်းပြီးမှ implementation စမည်။

### Phase 1 — Score model နှင့် parser foundation

- Pitch, duration, note, rest, measure, voice, part, score model တည်ဆောက်ရန်။
- လိုအပ်သော MusicXML subset ကို deterministic diagnostics ဖြင့် parse လုပ်ရန်။
- Invalid input ကို မဖျက်ဘဲ recovery policy သတ်မှတ်ရန်။

**Gate:** representative MusicXML fixtures များကို stable score model အဖြစ် ပြောင်းနိုင်ရမည်။

### Phase 2 — Geometry နှင့် layout foundation

- Staff, clef, note/rest placement, barline နှင့် basic spacing ကို တည်ဆောက်ရန်။
- Single staff, multi-staff နှင့် basic TAB အတွက် layout contract သတ်မှတ်ရန်။
- Page/scroll output ကို သီးခြားအလွှာအဖြစ် ထိန်းရန်။

**Gate:** representative scores များတွင် clipping၊ overlap နှင့် non-deterministic placement မရှိရ။

### Phase 3 — SVG renderer နှင့် public API

- Core geometry ကို SVG output အဖြစ် render လုပ်ရန်။
- Parse → model → layout → render flow ကို public API တစ်ခုတည်းဖြင့် ဖော်ပြရန်။
- Diagnostics နှင့် output ownership/mutation policy ကို documentation ထဲတွင် ရှင်းပြရန်။

**Gate:** fixture တစ်ခုချင်းစီအတွက် reproducible SVG နှင့် diagnostics ရှိရမည်။

### Phase 4 — Verification နှင့် cleanup

- Typecheck, lint, format, unit tests နှင့် render fixtures ကို run ရန်။
- Duplicate logic၊ မသုံးတော့သော path နှင့် မရှင်းသော abstraction များကို evidence ဖြင့် ရှင်းရန်။
- Core v1 acceptance report နှင့် နောက်ပိုင်း backlog ကို ရေးရန်။

**Gate:** clean install မှ reproducible verification အောင်မြင်ပြီးမှ Core v1 ကို complete ဟု သတ်မှတ်မည်။

## 5. ယခုအဆင့်တွင် မလုပ်သေးသောအရာများ

OMR၊ automatic condensing၊ advanced MusicXML round-trip preservation၊ production SoundFont/audio၊ accessibility completeness၊ host/UI integration၊ Video/Writer integration နှင့် အခြား product modules များကို Core v1 ပြီးမှ သီးခြား scope ဖြင့် ဆုံးဖြတ်မည်။

## 6. လုပ်ဆောင်မှုစည်းမျဉ်း

တစ်ကြိမ်လျှင် phase တစ်ခုသာ လုပ်မည်။ Phase gate မအောင်မြင်ပါက နောက် phase သို့ မရွှေ့ရ။ Code ပြင်တိုင်း သက်ဆိုင်ရာ test နှင့် status note ကို အတူ update လုပ်မည်။ Plan ထဲရှိ item ကို implementation evidence မရှိဘဲ complete မသတ်မှတ်ရ။

## 7. Definition of done

Core v1 သည် scope ထဲရှိ parser၊ score model၊ geometry၊ layout၊ SVG renderer နှင့် public API များအတွက် source၊ tests၊ fixtures၊ documentation နှင့် reproducible verification evidence ပြည့်စုံသောအခါ ပြီးစီးသည်ဟု သတ်မှတ်မည်။
