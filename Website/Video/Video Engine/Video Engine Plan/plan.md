# M Sharing Video Engine — တိုးတက်ထားသော Plan မူကြမ်း

**အခြေအနေ:** လက်ရှိ code ကို စစ်ဆေးပြီး အကြံပြုထားသော Plan ပြင်ဆင်ချက်ဖြစ်သည်။ Audit baseline သည် 2026-12-11 ရက်နေ့ရှိ `main` commit `03750e35acc22d082e0a3a859d67512989cf640e` ဖြစ်သည်။

## ရည်ရွယ်ချက်နှင့် Engine နယ်နိမိတ်

Video Engine သည် Notation Engine နှင့် Sound Engine တို့၏ output ကို အသုံးပြုပြီး video frame များကို ပေါင်းစပ်ခြင်း၊ အချိန်လိုက်ရေးဆွဲခြင်း၊ browser recorder မှတစ်ဆင့် WebM ဖိုင်ထုတ်ခြင်းကို တာဝန်ယူရမည်။ MusicXML ကို ကိုယ်တိုင် parse လုပ်ခြင်း၊ notation ကို ထပ်မံ layout/render လုပ်ခြင်း၊ အသံကို ကိုယ်တိုင် synthesize လုပ်ခြင်း မလုပ်ရ။ ဒီနယ်နိမိတ်ကို ရှိပြီးသား Plan ကလည်း သတ်မှတ်ထားသည်။ [1] [2]

```text
MusicXML
   │
   ▼
Notation Engine ── canonical Score + page SVG + timing ──► Video Engine
   │                                                       │
   └── canonical Score + timing ──► Sound Engine ── audio track
                                                           │
                                      composeVideoFrame + recordCanvasVideo
                                                           │
                                                           ▼
                                                preview / WebM download
```

Notation Engine ၏ canonical `Score` သည် notation၊ cursor၊ count၊ drum hit နှင့် အသံဖွင့်ခြင်းတို့အတွက် တစ်ခုတည်းသော source of truth ဖြစ်ရမည်။ Web host သည် ဖိုင်ရွေးချယ်မှု၊ UI state၊ အင်ဂျင်များကို ခေါ်သုံးခြင်းနှင့် status ပြသခြင်းကိုသာ ကိုင်တွယ်ရမည်။ [1] [5] [6]

## လက်ရှိ `main` တွင် အတည်ပြုနိုင်သည့် အခြေအနေ

| အပိုင်း | စစ်ဆေးတွေ့ရှိချက် | အကျိုးဆက် |
| --- | --- | --- |
| Engine ခွဲခြားမှု | `notation-video-adapter.js`, `video-composition.js`, `video-encoder.js` နှင့် `drum-visuals.js` တို့သည် သတ်မှတ်ထားသော ကန့်သတ်ချက်အတွင်း အလုပ်လုပ်နေသည်။ | Parser၊ layout နှင့် sound synthesis ကို Video Engine ထဲ မရွှေ့ရ။ [1] [2] |
| Browser export | Chromium စစ်ဆေးမှုက 54 စက္ကန့်ကြာ 1920×1080 WebM ကို VP9 video နှင့် Opus audio ပါဝင်စွာ ထုတ်ပေးခဲ့သည်။ | Export ကို လုံးဝမရှိသေးဟု မှတ်သားထားသော အဟောင်း Plan စာသားကို ပြန်ညှိရန်လိုသည်။ [5] [6] |
| Node tests | Video Engine test 13 ခုအနက် 12 ခု အောင်မြင်ပြီး၊ တစ်ခုက `m-sharing-notation-engine` file dependency မတပ်ဆင်ထားသောကြောင့် import မအောင်မြင်ခဲ့သည်။ | Clean checkout တွင် install လုပ်ရန်အဆင့်ကို မှတ်တမ်းတင်ပြီး ပြင်ဆင်ပြီးနောက် 13/13 ပြန်စစ်ရမည်။ ဒီတစ်ကြိမ်ရလဒ်က code bug ဖြစ်ကြောင်း မသက်သေပြပါ။ [2] |
| Count Voice | Count label ပြသမှု ရှိသော်လည်း Count Voice 1/2၊ On/Off နှင့် volume များသည် R2 အသံဖိုင်များနှင့် မချိတ်ဆက်ရသေးပါ။ | Voice mapping ကို အတည်ပြုသည်အထိ open item အဖြစ်ထားရမည်။ [1] [2] |
| Audio/video timing | Export callback က Sound Engine ကို စတင်ခေါ်သော်လည်း video time နှင့် audio schedule အတွက် တူညီသော start timestamp မသတ်မှတ်ထားပါ။ | Shared clock/scheduled-start contract နှင့် drift စမ်းသပ်မှု လိုအပ်သည်။ [3] [5] |
| Failure handling | Encoder သည် `MediaRecorder` error, cancellation နှင့် အချိန်မတိုင်မီ failure များအတွက် cleanup test မရှိပါ။ | Failure ဖြစ်လျှင် recorder၊ animation frame နှင့် stream မကျန်ခဲ့ကြောင်း စစ်ဆေးရမည်။ [3] |
| စက်ပေါ်စမ်းသပ်မှု | Headless mobile emulation ဖြင့် device-audio harness ကို စစ်ဆေးပြီးဖြစ်သည်။ Physical phone/tablet ပေါ်ရှိ audio route၊ latency၊ battery နှင့် memory ကို မစမ်းရသေးပါ။ | Emulation ရလဒ်ကို real-device QA ပြီးပြီဟု မမှတ်ရ။ [1] [2] |

Web Plan ၏ Phase 4A/4B မှာ video export မရသေးဟု ရေးထားသော်လည်း လက်ရှိ browser test က WebM export ကို အောင်မြင်စွာ စစ်ဆေးထားသည်။ ထို့ကြောင့် နောက်တစ်ကြိမ် အတည်ပြု Plan update တွင် Web Plan နှင့် Video Engine Doc တို့၏ status ကို တစ်ပြိုင်တည်းညှိရမည်။ ဒီမူကြမ်းက အဲဒီဖိုင်များကို မပြင်ထားပါ။ [2] [5] [6]

## အတည်ပြုထားသည့် ဆုံးဖြတ်ချက်များကို ဆက်ထိန်းရန်

1. **Notation source တစ်ခုတည်းထားရန်။** MusicXML သည် Notation Engine မှတစ်ဆင့်သာ Score ဖြစ်လာရမည်။ Video Engine က ဒုတိယ parser၊ score model သို့မဟုတ် notation renderer မဖန်တီးရ။
2. **V1 output ကို WebM/MediaRecorder အဖြစ်ထားရန်။** လက်ရှိ scope တွင် custom codec သို့မဟုတ် WebCodecs pipeline မထည့်ရ။ WebCodecs သည် video/audio chunks ကို encode လုပ်ပေးသော်လည်း MP4/WebM container ထဲ mux လုပ်ပေးခြင်း မရှိသောကြောင့် သီးခြား muxer လိုအပ်သည်။ [10]
3. **Format ကို runtime တွင်ရွေးရန်။** VP9 WebM ကို အရင်စမ်းပြီး၊ မရလျှင် VP8 သို့မဟုတ် browser ၏ WebM default ကို စမ်းရမည်။ `MediaRecorder.isTypeSupported()` က true ပြန်ပေးသည်ဆိုရုံဖြင့် record အောင်မြင်မည်ဟု မသတ်မှတ်ရ။ Resource မလုံလောက်လျှင် export ပျက်နိုင်သဖြင့် constructor၊ recorder error နှင့် နောက်ဆုံး Blob ကိုပါ စစ်ရမည်။ [7] [8]
4. **Duration ကို တစ်ခုတည်းအသုံးပြုရန်။** လက်ရှိ score duration၊ အနည်းဆုံး 2.5 စက္ကန့်၊ အများဆုံး 60 စက္ကန့်စည်းမျဉ်းကို ဆက်ထိန်းရမည်။ Video၊ audio၊ count နှင့် progress တို့သည် ထို duration တစ်ခုတည်းကို အသုံးပြုရမည်။ 60 စက္ကန့်ထက်ရှည်လျှင် cap ကို အသုံးပြုသူအား မစတင်မီနှင့် ရလဒ်တွင် ပြသရမည်။ [1] [4]
5. **Preview နှင့် export တူညီရမည်။** နှစ်ခုလုံးသည် `composeVideoFrame()` ကို ခေါ်ရမည်။ ရှိပြီးသား 16:9, 9:16 နှင့် 1:1 output အရွယ်အစားများကို ဆက်ထိန်းရမည်။ [1] [2]
6. **Count Voice ကို မချိတ်ဆက်ရသေးလျှင် feature အဖြစ် မပြသရ။** Voice 1/2 သည် R2 folder နှစ်ခုနှင့် ဆက်စပ်သလား၊ ဖိုင်တစ်ခုတည်းလား အတည်ပြုရန်လိုသည်။ Mapping မရှိလျှင် အလုပ်မလုပ်သေးသော control များကို UI မှ ဖယ်ရှားရမည်။ Mapping ရှိလျှင် Preview နှင့် export နှစ်ခုစလုံးတွင် တူညီသောအသံ၊ On/Off နှင့် volume ကို သုံးရမည်။ [1]

## အဆင့်လိုက် လုပ်ငန်းစဉ်နှင့် အောင်မြင်မှုစံ

### အဆင့် 0 — အခြေအနေ၊ ဆုံးဖြတ်ချက်နှင့် clean test setup ကို ညှိခြင်း

ပထမဦးစွာ Product ဆုံးဖြတ်ချက်များကို ရေးသားအတည်ပြုရမည်။ Count Voice R2 mapping၊ export တွင် audio မပြင်ဆင်နိုင်လျှင် silent export ကို ခွင့်ပြုမပြု၊ ပံ့ပိုးမည့် browser/device စာရင်းနှင့် 60 စက္ကန့် cap ကို ဆက်ထားမထားတို့ ပါဝင်ရမည်။

Test လုပ်နည်းကို clean clone မှ စတင်နိုင်အောင် မှတ်တမ်းတင်ရမည်။ Video Engine test က Sound Engine ၏ `file:` dependency ကို လိုအပ်သောကြောင့် package install/build အဆင့်နှင့် စစ်ဆေးရန် command ကို Video Doc ထဲ ထည့်ရမည်။

**ပြီးမြောက်မှုစံ:** Count Voice အတွက် ရွေးချယ်မှု သို့မဟုတ် UI မှဖယ်ရှားမည့်ဆုံးဖြတ်ချက် ရှိရမည်။ Clean checkout setup ပြီးနောက် Video Engine test 13/13 အောင်ရမည်။ Web Plan၊ Video Plan နှင့် Doc တို့တွင် export status တူညီရမည်။

### အဆင့် 1 — Export အတွက် မပြောင်းလဲသော snapshot ဖန်တီးခြင်း

Export စတင်ချိန်တွင် Score၊ page SVG များ၊ title၊ color၊ logo၊ ratio၊ count pattern၊ Sound Model၊ volume နှင့် duration တို့ကို တစ်ခါတည်း snapshot ယူရမည်။ လက်ရှိ host ၏ draw callback သည် export လည်ပတ်နေစဉ် UI value များကို တိုက်ရိုက်ဖတ်နေသည်။ ထို့ကြောင့် အသုံးပြုသူက export အတွင်း setting ပြောင်းလျှင် clip ၏ နောက်ပိုင်း frame များက အစပိုင်းနှင့် မတူနိုင်သည်။ [5]

Export အတွင်း form များကို ပိတ်ထားခြင်း သို့မဟုတ် snapshot မှသာ frame ဆွဲခြင်းကို ရွေးချယ်ရမည်။ Notation image၊ logo၊ font နှင့် audio track တို့ အဆင်သင့်ဖြစ်ကြောင်း စစ်ပြီးမှ recording စရမည်။ Audio ကို မရနိုင်ပါက default အနေဖြင့် အသံမပါဘဲ အောင်မြင်သကဲ့သို့ မထုတ်ရ။ အသုံးပြုသူက silent export ကို တိတိကျကျရွေးချယ်စေခြင်း သို့မဟုတ် export ကို ရပ်ခြင်း လုပ်ရမည်။

**ပြီးမြောက်မှုစံ:** Export စတင်ပြီးနောက် UI setting မည်သို့ပြောင်းပြောင်း ထွက်လာသော clip သည် စတင်ချိန် snapshot နှင့် တူညီရမည်။ Audio မရပါက status သည် ရှင်းလင်းစွာပြရမည်။ Silent export ကို အသုံးပြုသူအတည်ပြုထားမှသာ download ဖွင့်ရမည်။

### အဆင့် 2 — Score timeline နှင့် audio/video clock ကို တစ်ညီတည်းလုပ်ခြင်း

Audio နှင့် frame များသည် တူညီသော Score နှင့် start point ကို အသုံးပြုရမည်။ `AudioContext.currentTime` သည် audio scheduling အတွက် သီးခြား timeline ဖြစ်ပြီး context suspended ဖြစ်နေစဉ် တိုးမလာပါ။ ၎င်းကို `performance.now()` နှင့် အလိုအလျောက်တူညီသည်ဟု မယူဆရ။ Web Audio specification က `getOutputTimestamp()` ဖြင့် audio context time နှင့် performance time ကို ဆက်စပ်တွက်နိုင်ကြောင်း ဖော်ပြထားသည်။ [11] [12]

အင်ဂျင်နှစ်ခု၏ တာဝန်နယ်နိမိတ်ကို မချိုးဘဲ အနည်းဆုံး scheduled-start interface တစ်ခု သတ်မှတ်ရမည်။ Sound Engine က လက်ခံနိုင်လျှင် AudioContext time အနာဂတ်တစ်ခုကို ပေးပြီး audio event များကို ထိုအချိန်မှစတင်စီစဉ်ရမည်။ Video Engine က AudioContext အတွင်း အသံကို ကိုယ်တိုင် schedule မလုပ်ရ။

Page timeline သည် စာမျက်နှာအရေအတွက်အလိုက် အချိန်ကို အညီအမျှခွဲနိုင်သော်လည်း musical event timing ရှိလျှင် အဲဒီအချိန်ကို ဦးစားပေးရမည်။ လက်ရှိ `createNotationVideoTimeline()` သည် page များကို requested duration အပေါ် အညီအမျှခွဲထားသည်။ ထို့ကြောင့် measure/page ကွာခြားသည့် score များတွင် page ပြောင်းချိန်ကို Score source IDs နှင့် event timing မှ ရယူရန် လိုအပ်သည်။ Timing mapping မရနိုင်သောအခါသာ equal-page fallback ကို သုံးရမည်။ [4]

**ပြီးမြောက်မှုစံ:** Test marker များဖြင့် A/V sync ကို စတင်ချိန်နှင့် clip အဆုံးတွင် တိုင်းတာနိုင်ရမည်။ အတည်ပြုထားသော စက်များပေါ်တွင် စတင်ချိန် offset သည် 100 ms အောက်၊ 60 စက္ကန့်အတွင်း စုစုပေါင်း drift သည် 100 ms အောက်ဖြစ်ရန် ရည်မှန်းရမည်။ ဤတန်ဖိုးများသည် project acceptance target ဖြစ်ပြီး browser standard သတ်မှတ်ချက်မဟုတ်ပါ။ Browser tab ပြောင်းခြင်း သို့မဟုတ် AudioContext suspend ဖြစ်ခြင်းကြောင့် timeline လွဲသွားပါက UI က ပြသရမည်။

### အဆင့် 3 — Encoder error၊ cancel နှင့် resource cleanup ကို ပြည့်စုံစေခြင်း

`recordCanvasVideo()` သည် MediaRecorder `error` event ကို ကိုင်တွယ်ရမည်။ `drawAt()`၊ `onStart()`၊ recorder constructor သို့မဟုတ် RAF callback ပျက်လျှင် Promise သည် စောင့်နေမနေဘဲ reject ဖြစ်ရမည်။ Cancel လုပ်နိုင်ရန် `AbortSignal` သို့မဟုတ် အလားတူ API ထည့်ပြီး record ကို ရပ်ရန်၊ RAF ကို cancel လုပ်ရန်၊ event listener များဖယ်ရှားရန်နှင့် Engine ကဖန်တီးထားသော canvas track ကိုပိတ်ရန် လိုအပ်သည်။ Host ပိုင် audio track ကို ownership မလွှဲထားလျှင် Encoder က မပိတ်ရ။ `stop()` ပြီးနောက် နောက်ဆုံး `dataavailable` Blob ရောက်မှသာ download ကို ဖွင့်ရမည်။ [3] [7]

Output ဖိုင်၏ extension နှင့် `Blob.type` သည် `MediaRecorder.mimeType` မှ ရရှိသော format နှင့် ကိုက်ညီရမည်။ Status တွင် WebM format နှင့် audio ပါ/မပါကို မှန်ကန်စွာ ပြရမည်။ Canvas capture သည် real-time capture ဖြစ်သောကြောင့် rAF သုံးထားရုံဖြင့် fixed frame rate အာမခံသည်ဟု မရေးရ။ [7] [8] [9]

**ပြီးမြောက်မှုစံ:** Success၊ unsupported MIME၊ constructor error၊ recorder `error`၊ `drawAt` error၊ user cancel နှင့် tab/background case တစ်ခုချင်းစီအတွက် test ရှိရမည်။ Case တစ်ခုစီပြီးနောက် recorder၊ animation frame သို့မဟုတ် Engine ပိုင် stream track မကျန်ရ။ Cancel လုပ်ထားသော export တွင် download ပေါ်မလာရ။

### အဆင့် 4 — Count Voice ကို product ဆုံးဖြတ်ချက်အတိုင်းသာ ချိတ်ဆက်ခြင်း

Voice mapping အတည်ပြုပြီးမှ R2 asset manifest သို့မဟုတ် တည်ငြိမ်သော asset path ကို ထည့်ရမည်။ အသံဖိုင်ကို Score-derived count timeline နှင့် တစ်ပြိုင်တည်းဖွင့်ရမည်။ COUNT card ရှိ count label နှင့် အသံထွက်သည် တူညီသော start time၊ tempo၊ meter၊ subdivision၊ pause/resume နှင့် cap ကို အသုံးပြုရမည်။ Volume 0 တွင် အသံမကြားရဘဲ On/Off နှင့် `None` ရွေးချယ်မှုများလည်း အလုပ်လုပ်ရမည်။

**ပြီးမြောက်မှုစံ:** Voice 1 နှင့် Voice 2 တစ်ခုစီအတွက် asset နှင့် mapping test ရှိရမည်။ Preview နှင့် export တွင် count beat/subdivision တူညီရမည်။ Disabled နှင့် `None` အခြေအနေတွင် voice track မပါရ။ Volume 0 နှင့် အသုံးပြုနိုင်သည့် အမြင့်ဆုံး volume တို့ကို စမ်းသပ်ရမည်။ Mapping ကို အတည်မပြုပါက အဲဒီ control များကို ဖယ်ရှားခြင်းသည် အောင်မြင်မှုဖြစ်သည်။

### အဆင့် 5 — Browser နှင့် physical device ဖြင့် release စစ်ဆေးခြင်း

Automated test များတွင် 16:9၊ 9:16၊ 1:1 အားလုံးအတွက် title၊ logo၊ notation၊ count၊ cursor နှင့် cap frame များကို စစ်ဆေးရမည်။ Output ကို MediaRecorder label တစ်ခုတည်းဖြင့် မစစ်ဘဲ Blob ကိုပြန်ဖွင့်ပြီး duration၊ video track၊ audio track နှင့် ဖိုင် extension တို့ကို အတည်ပြုရမည်။ Supported browser matrix ကို ထုတ်ကုန်က အရင်ဆုံး သတ်မှတ်ရမည်။ Browser တစ်ခုတွင် သက်ဆိုင်ရာ MIME မရလျှင် error ကို ရှင်းလင်းစွာ ပြရမည်။

Device QA တွင် အနည်းဆုံး target Android/Chrome နှင့် iPhone/Safari ပေါ်တွင် export လုပ်ရမည်။ Speaker၊ wired headphone နှင့် Bluetooth route၊ screen lock/background၊ ဖုန်းဝင်လာသည့် interruption၊ 60 စက္ကန့် export၊ battery/temperature/memory နှင့် A/V sync တို့ကို မှတ်တမ်းတင်ရမည်။ Device harness ရလဒ်တွင် model၊ OS၊ browser version၊ output route နှင့် test date ထည့်ရမည်။

**ပြီးမြောက်မှုစံ:** Clean setup ပြီးနောက် Node tests 13/13 pass ဖြစ်ရမည်။ Web drum map 3/3 pass ဖြစ်ရမည်။ Chromium export browser test pass ဖြစ်ပြီး ရွေးချယ်ထားသော browser matrix အတွက် အသုံးပြုနိုင်/မရနိုင်အခြေအနေ မှတ်တမ်းတင်ထားရမည်။ Physical device run မပြီးမချင်း audio latency၊ battery နှင့် memory ကို “ပြီးပြီ” ဟု မမှတ်ရ။

## အပြင်အဆင်နယ်နိမိတ်နှင့် နောက်ဆင့်တိုးချဲ့မှု

လက်ရှိအလုပ်၏ scope သည် browser အတွင်း WebM export၊ ရှိပြီးသား frame composition နှင့် Score/Sound Engine integration ဖြစ်သည်။ Server-side transcoding၊ MP4 export၊ custom codec၊ Video Engine ထဲတွင် notation renderer၊ MusicXML parser၊ Writer Engine workflow နှင့် အခြား instrument workflow များကို ဒီ plan ထဲမထည့်ရ။ WebCodecs ကို စဉ်းစားမည်ဆိုလျှင် MP4 လိုအပ်ချက်၊ muxer၊ browser support နှင့် device load ကို သီးခြားဆုံးဖြတ်ချက်အသစ်အဖြစ် တင်ပြရမည်။ [10]

## ကိုးကားချက်များ

[1]: https://github.com/idetsminmh1995-spec/msharing0008/blob/03750e35acc22d082e0a3a859d67512989cf640e/Website/Video/Video%20Engine/Video%20Engine%20Plan/plan.md "လက်ရှိ Video Engine Plan"
[2]: https://github.com/idetsminmh1995-spec/msharing0008/blob/03750e35acc22d082e0a3a859d67512989cf640e/Website/Video/Video%20Engine/Video%20Engine%20Doc/DOC.md "လက်ရှိ Video Engine Documentation"
[3]: https://github.com/idetsminmh1995-spec/msharing0008/blob/03750e35acc22d082e0a3a859d67512989cf640e/Website/Video/Video%20Engine/Video%20Engine/video-encoder.js "လက်ရှိ Canvas Video Encoder"
[4]: https://github.com/idetsminmh1995-spec/msharing0008/blob/03750e35acc22d082e0a3a859d67512989cf640e/Website/Video/Video%20Engine/Video%20Engine/notation-video-adapter.js "Notation Video Adapter နှင့် Timeline"
[5]: https://github.com/idetsminmh1995-spec/msharing0008/blob/03750e35acc22d082e0a3a859d67512989cf640e/Website/Web/Web/drum-studio.js "Create Video host integration"
[6]: https://github.com/idetsminmh1995-spec/msharing0008/blob/03750e35acc22d082e0a3a859d67512989cf640e/Website/Web/Web%20Plan/plan.md "လက်ရှိ Web Plan"
[7]: https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder "MDN MediaRecorder"
[8]: https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder/isTypeSupported_static "MDN MediaRecorder isTypeSupported"
[9]: https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/captureStream "MDN HTMLCanvasElement captureStream"
[10]: https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API/Video_processing_concepts "MDN WebCodecs video processing concepts"
[11]: https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/currentTime "MDN BaseAudioContext currentTime"
[12]: https://www.w3.org/TR/webaudio-1.1/ "W3C Web Audio API 1.1"

**Single public notation boundary (2026-12-27):** The canonical Notation Engine is the single public Notation Engine; no legacy notation engine is a supported dependency.

## Metronome Video design-plan reference

| Feature | Design assets | Plan |
| --- | --- | --- |
| Metronome Video | [`Website/Video/Metronome Video/design/`](../../Metronome%20Video/design/) | [`Website/Video/Metronome Video/plan/plan.md`](../../Metronome%20Video/plan/plan.md) |
