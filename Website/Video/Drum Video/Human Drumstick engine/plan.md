# Human Drumstick Engine — အစီအစဉ်

**အခြေအနေ:** အကောင်အထည်ဖော်ရေးအစီအစဉ်။ Engine code ကို မရေးရသေးပါ။ Drum Video Plan ၏ Section 8 ကို ဆက်လက်၍ အသေးစိတ်ချဲ့ထွင်ထားသည်။ [1]

## ရည်ရွယ်ချက်

Human Drumstick Engine သည် canonical score မှ ရရှိပြီးသား drum hit များကို လူတစ်ယောက်က တီးခတ်ရာတွင် မည်သည့်လက်/ခြေကို ရွေးချယ်ပုံ၊ တီးမည့်အချိန်မတိုင်မီ မည်သို့ပြင်ဆင်လှုပ်ရှားပုံ၊ တီးချက်နှင့် တီးပြီးနောက် stick ပြန်တက်လာပုံတို့အပေါ် အခြေခံ၍ လှုပ်ရှားမှုကို တွက်ချက်သည်။ Video time တစ်ခုစီအတွက် တူညီသော input နှင့် တူညီသော setting များကို ပေးလျှင် တူညီသော frame state ကို ပြန်ပေးရမည်။

ဤ Engine သည် ဂီတဖိုင်ကို ဖတ်ခြင်း၊ score ကို ပြောင်းလဲခြင်း သို့မဟုတ် audio ဖန်တီးခြင်း မပြုပါ။ Drum Animation Engine ကို သက်ဆိုင်ရာအချိန်တွင် မည်သည့်ခြေ/လက်က တီးမည်၊ stick က မည်သည့်နေရာသို့ ရွေ့နေသည်၊ မည်သည့် drum highlight ကို ဖွင့်ရမည်တို့ကို ပေးသည်။ တူညီသော event timeline ကို နောက်ပိုင်း 3D rendering တွင်လည်း အသုံးပြုနိုင်သည်။ [1]

## ယခင် Drum Video Plan နှင့် ကိုက်ညီမှု

Drum Video Plan ၏ လက်ရှိ MVP တွင် input များမှာ canonical Score မှ drum hit များနှင့် video time ဖြစ်သည်။ Output တွင် အနီးအနားရှိ hit တစ်ခုစီအတွက် MIDI note၊ limb၊ hand၊ strike time၊ strength နှင့် Drum Animation တွင် ပြသမည့် highlight ပါဝင်သည်။ Lookahead၊ lookbehind၊ လက်ရွေးချယ်မှု၊ ခြေဖြင့်တီးချက်၊ strike/rebound pose နှင့် highlight စတင်/ပြီးဆုံးချိန်တို့သည် ဤ Engine ၏ တာဝန်ဖြစ်သည်။ [1]

| တာဝန် | Human Drumstick Engine | တာဝန်မဟုတ်သည့်အရာ |
| --- | --- | --- |
| တီးချက်တစ်ခုစီအတွက် hand/foot နှင့် L/R ဆုံးဖြတ်ခြင်း | ဟုတ်သည် | — |
| လူတီးသမား profile၊ kit နေရာချထားမှုနှင့် sticking override ကို အသုံးပြုခြင်း | ဟုတ်သည် | — |
| Strike မတိုင်မီ ပြင်ဆင်မှု၊ တီးချက်၊ rebound နှင့် ပြန်လည်ပြင်ဆင်သည့် pose ကို တွက်ချက်ခြင်း | ဟုတ်သည် | — |
| Highlight ၏ key နှင့် အချိန်ကာလကို event တစ်ခုနှင့် ချိတ်ဆက်ခြင်း | ဟုတ်သည် | — |
| Canonical hit ၏ အချိန်၊ တန်ဖိုး သို့မဟုတ် အားကို အကြောင်းပြချက်မရှိဘဲ ပြောင်းလဲခြင်း | မဟုတ်ပါ | Notation/Score timing contract |
| MusicXML/MIDI ဖတ်ခြင်း၊ notation ရေးဆွဲခြင်း၊ audio ပေါင်းစပ်ဖန်တီးခြင်း၊ video encode လုပ်ခြင်း | မဟုတ်ပါ | သက်ဆိုင်ရာ Engine များ |
| Drum ပုံများ နေရာချခြင်း၊ highlight ပုံများ ရေးဆွဲခြင်း | မဟုတ်ပါ | Drum Animation Engine |
| လူတစ်ယောက်၏ အရိုးစု/ကိုယ်ခန္ဓာ လှုပ်ရှားမှုတစ်ခုလုံးကို အတုယူခြင်း | MVP တွင် မပါဝင်ပါ | အနာဂတ် character/rig ဆိုင်ရာ ဆုံးဖြတ်ချက် |

## တကယ့်တီးသမားများ၏ လှုပ်ရှားမှုမှ ရရှိသည့် လိုအပ်ချက်များ

လူတီးသမားတစ်ယောက်သည် တီးချက်ဖြစ်သည့်အချိန်မှသာ ရုတ်တရက်လှုပ်ရှားမှု စတင်ခြင်းမဟုတ်ပါ။ တီးချက်မတိုင်မီ stick ကို ပြင်ဆင်ထားပြီး၊ ထိရမည့်နေရာနှင့် လိုချင်သည့်အားအလိုက် အောက်သို့ ရွှေ့ကာ drum ကို ထိပြီးနောက် rebound ဖြစ်စေပြီး၊ နောက်တီးချက်အတွက် ဆက်လက်ပြင်ဆင်သည်။ Vic Firth ၏ သင်ကြားရေးအကြောင်းအရာတွင် rebound/free/natural stroke ကို drum set တီးခတ်မှု၏ အခြေခံနည်းလမ်းအဖြစ် ရှင်းပြထားသည်။ [3]

Kinematics ဆိုင်ရာ သုတေသနတွင် အတွေ့အကြုံရှိတီးသမားများ၏ ထပ်ခါတလဲလဲ လှုပ်ရှားမှုသည် အစပြုသူများထက် ပိုမိုတည်ငြိမ်ကြောင်း တွေ့ရှိခဲ့သည်။ ထို့အပြင် ကျွမ်းကျင်တီးသမားများသည် လက်ကောက်ဝတ်နှင့် လက်ချောင်းထိပ်ကဲ့သို့ အလေးချိန်နည်းသည့် အစိတ်အပိုင်းများကို ပိုမိုထိရောက်စွာ အသုံးပြုခဲ့ကြသည်။ သို့သော် ထိုသုတေသနတွင် ပါဝင်သူများမှာ ညာသန်အမျိုးသားတီးသမားများဖြစ်ပြီး၊ rebound pad တစ်ခုပေါ်တွင် လက်တစ်ဖက်တည်းဖြင့် ထပ်ခါတလဲလဲ လေ့ကျင့်ခဲ့ကြသည်။ ထို့ကြောင့် ထိုသုတေသနကို kit၊ တီးသမား သို့မဟုတ် stroke အမျိုးအစားအားလုံးအတွက် တူညီသော pose သတ်မှတ်ပေးရမည့် စည်းမျဉ်းအဖြစ် မသုံးရပါ။ [2]

PAS ၏ 40 International Drum Rudiments တွင် single/double/multiple-bounce rolls၊ paradiddle/diddle၊ flam နှင့် drag ကဲ့သို့ sticking ပုံစံအမျိုးမျိုးကို ခွဲခြားထားသည်။ ဤအမည်များသည် တီးချက်အများအပြား၊ နှစ်ချက်တီးခြင်း၊ grace note သို့မဟုတ် လက်အလှည့်အစီအစဉ်တို့ကို သီးခြားလိုအပ်စေနိုင်သည်။ Score သို့မဟုတ် preprocessing အဆင့်က ၎င်းတို့ကို သီးခြား canonical hit များအဖြစ် ထုတ်ပေးထားမှသာ Engine သည် ထိုအစီအစဉ်အတိုင်း တိတိကျကျ ပုံဖော်မည်။ Engine ကိုယ်တိုင်က notation မှ ornament များကို ခန့်မှန်းဖန်တီး၍ ထပ်မထည့်ရပါ။ [4]

Dynamics ပြောင်းလဲသည့်အခါ တီးချက်မတိုင်မီ stick ပြင်ဆင်ပုံနှင့် လှုပ်ရှားပုံလည်း ပြောင်းလဲသည်။ Engine သည် score ၏ velocity/accent ကို အားသတ်မှတ်ရန် input အဖြစ် သုံးနိုင်သည်။ သို့သော် MIDI velocity ကို တကယ့်တီးချက်၏ ရုပ်ပိုင်းဆိုင်ရာအား သို့မဟုတ် အသံ၏ decibel အဆင့်ဟု တိုက်ရိုက်မယူဆရပါ။ လှုပ်ရှားမှုပမာဏနှင့် sound response သည် drum surface၊ tempo နှင့် တီးခတ်ပုံတို့အပေါ် မူတည်သည်။ [5]

လူ၏ timing ကွာဟမှုကို စိတ်ကြိုက် random jitter အဖြစ် သတ်မှတ်ခြင်းသည် တကယ့်တီးခတ်မှုကို မော်ဒယ်လုပ်ခြင်း မဟုတ်ပါ။ လေ့လာမှုတစ်ခုတွင် တိုင်းတာခဲ့သော drum-kit microtiming ကွာဟမှု၏ 65 ရာခိုင်နှုန်းအထိကို ထပ်တလဲလဲဖြစ်ပေါ်သော systematic pattern များဖြင့် ရှင်းပြနိုင်ခဲ့သည်။ အခြား groove လေ့လာမှုတစ်ခုတွင် residual microtiming နှင့် pattern variability တို့သည် အကဲဖြတ်ချက်အပေါ် သက်ရောက်မှုမရှိခဲ့ဘဲ၊ syncopation၊ event density နှင့် နားထောင်သူက သက်ဆိုင်ရာစတိုင်ကို နှစ်သက်ခြင်းရှိမရှိတို့က ပိုမိုဆက်စပ်ခဲ့သည်။ ထို့ကြောင့် V1 တွင် score ၏ hit time ကို အတိအကျ ထိန်းသိမ်းမည်။ နောင်တွင် humanize mode ထည့်သွင်းပါက အမည်သတ်မှတ်ထားသော profile၊ တည်ငြိမ်သော random seed နှင့် ကန့်သတ်ထားသည့် ပြောင်းလဲမှုများကို အသုံးပြုမည်။ Audio နှင့် ရုပ်ပုံဖော်ပြမှုတွင် မတူညီသောအချိန်များ သတ်မှတ်ခြင်းကို ခွင့်မပြုပါ။ [6] [7]

Drum kit ၏ နေရာချထားမှု၊ တီးသမား၏ ကိုယ်ခန္ဓာအရွယ်အစားနှင့် လက်လှမ်းမီသည့်အကွာအဝေးတို့သည် လှုပ်ရှားမှုလမ်းကြောင်းအပေါ် သက်ရောက်မှုရှိသည်။ အရင်းအမြစ်များတွင် တီးသမားအားလုံးနှင့် ကိုက်ညီသော နေရာချထားမှုတစ်မျိုးတည်း မရှိကြောင်း ဖော်ပြထားသည်။ ထို့ကြောင့် handedness၊ open/cross-handed playing နှင့် instrument position တို့ကို ပြင်ဆင်သတ်မှတ်နိုင်စေရမည်ဖြစ်ပြီး၊ ကျန်းမာရေး သို့မဟုတ် ဒဏ်ရာကာကွယ်ရေးဆိုင်ရာ အာမခံချက်များ မပေးရပါ။ [8] [9]

## Input စာချုပ်

Engine သို့ score parser မဟုတ်ဘဲ canonical drum-hit event များ၏ စာရင်းကို ပေးရမည်။ ဖြစ်နိုင်ပါက event တစ်ခုစီတွင် အောက်ပါအချက်အလက်များ ပါဝင်ရမည်။

| Field | လိုအပ်ချက် | ရှင်းလင်းချက် |
| --- | --- | --- |
| `eventId` | မဖြစ်မနေလိုအပ်သည် | ထပ်မနေသော ID၊ Video၊ Sound နှင့် Drum Animation တို့တွင် event များကို ချိတ်ဆက်သတ်မှတ်ရန် အသုံးပြုသည် |
| `midi` | မဖြစ်မနေလိုအပ်သည် | Hit နှင့် drum asset mapping ရွေးချယ်ရန် အသုံးပြုသည် |
| `scoreTime` | မဖြစ်မနေလိုအပ်သည် | Canonical performance timeline ပေါ်ရှိ တီးချက်၏ အတိအကျအချိန် |
| `velocity` သို့မဟုတ် `strength` | ရရှိနိုင်ပါက | Accent/dynamic အချက်အလက်၊ တန်ဖိုးနှင့် scale ကို upstream contract တွင် သတ်မှတ်ရမည် |
| `instrumentRole` / `limb` | ရရှိနိုင်ပါက | Upstream score contract မှ ရရှိသည့် drum role နှင့် လက်/ခြေအမျိုးအစား |
| `sticking` | ရွေးချယ်နိုင်သည် | Score/အသုံးပြုသူက ပေးသည့် `L`၊ `R` သို့မဟုတ် သီးခြား override။ ပေးထားလျှင် အလိုအလျောက် မပြောင်းရ |
| `articulation` | ရွေးချယ်နိုင်သည် | Accent၊ ghost၊ grace/flam/drag၊ roll ကဲ့သို့ upstream က သတ်မှတ်ထားသော အမှတ်အသားများသာ |
| `sourceOrder` | ရရှိနိုင်ပါက | အချိန်တူ event များတွင် tie-break ကို တည်ငြိမ်စေရန် အသုံးပြုသည့် အစီအစဉ် |

`limb` သို့မဟုတ် instrument role မပါလာပါက Human Drumstick Engine သည် ထည့်သွင်းပေးထားသော MIDI-to-limb mapping ကိုသာ အသုံးပြုရမည်။ မသိသော MIDI ကို ခန့်မှန်း၍ လက် သို့မဟုတ် ခြေအဖြစ် သတ်မှတ်ခြင်းမပြုဘဲ အမည်သတ်မှတ်ထားသော diagnostic ကို ပြန်ပေးရမည်။ Role ရှာရန် ဖိုင်ကို ထပ်မံ parse မလုပ်ရပါ။

Setting များတွင် တီးသမား၏ handedness၊ lead hand၊ open/cross-handed style၊ MIDI/instrument mapping၊ kit နေရာချထားမှု၊ sticking preset၊ pose အရွယ်အစားကန့်သတ်ချက်နှင့် ရွေးချယ်နိုင်သော humanization profile တို့ ပါဝင်သည်။ Setting တစ်ခုခု မရှိပါက project owner က baseline profile တစ်ခုကို ရွေးချယ်မသတ်မှတ်မချင်း Engine သည် implicit left/right ခန့်မှန်းချက် မပြုရပါ။ Default အားလုံးကို ရှင်းလင်းစွာ ဖော်ပြထားပြီး version သတ်မှတ်ထားရမည်။

## အထွက်စာချုပ်

`stateAt(time)` ကဲ့သို့ pure function တစ်ခုသည် သတ်မှတ်ထားသော video time ရှိ frame state ကို ပြန်ပေးသည်။ အတွင်းပိုင်းတွင် hit အားလုံးအတွက် performance timeline ကို ဦးစွာဖန်တီးပြီး၊ ထို့နောက် မည်သည့်အချိန်တွင်မဆို ထို timeline ကို ဖတ်ရှုသည့်ပုံစံကို အကြံပြုသည်။ ဤနည်းဖြင့် preview၊ 24/30/60 fps export နှင့် အချိန်မရွေး seek လုပ်သည့်အခါ တူညီသော pose ကို ရရှိမည်။

Frame state ရှိ hit တစ်ခုစီတွင် အနည်းဆုံး အောက်ပါတို့ ပါဝင်ရမည်။

- `eventId`, `midi`, `limb` (`hand` သို့မဟုတ် `foot`), `hand` (`L`, `R` သို့မဟုတ် `null`)။
- Canonical `strikeTime`၊ score မှရသော `strength` နှင့် အသုံးပြုနေသော profile ၏ ID။
- `highlightKey` (MIDI နှင့် လိုအပ်သည့်အခါ hand suffix)၊ highlight ၏ `start/end` နှင့် fade တန်ဖိုး။
- ထိုအချိန်ရှိ hand/stick/foot pose သို့မဟုတ် renderer က အသုံးပြုမည့် trajectory တန်ဖိုး။
- အခြေအနေ — `preparing`, `downstroke`, `contact`, `rebound`, `recovery` သို့မဟုတ် `idle`။
- မသေချာသော assignment သို့မဟုတ် မဖြစ်နိုင်သော ထပ်နေမှုများကို ဖုံးကွယ်မထားသည့် `diagnostics`။

`hand:null` သည် foot hit ဖြစ်ခြင်း၊ သို့မဟုတ် လက်ရွေးချယ်မှု မသေချာခြင်း/မဖြစ်နိုင်ခြင်းကို ဆိုလိုနိုင်သည်။ ဤအခြေအနေနှစ်ခုကို `limb` နှင့် diagnostic ဖြင့် ခွဲခြားရမည်။ Highlight key သည် parent Plan တွင် သတ်မှတ်ထားသော R2 manifest ၏ `MIDI+L/R` နှင့် foot အတွက် `MIDI` စည်းမျဉ်းကို လိုက်နာရမည်။ [1]

## လက်နှင့် ခြေလက် ရွေးချယ်မှု စည်းမျဉ်းများ

Assignment ကို hit တစ်ခုတည်းကို ကြည့်ပြီး မဆုံးဖြတ်ရ။ အောက်ပါအစီအစဉ်အတိုင်း လုပ်ဆောင်ရမည်။

1. **သတ်မှတ်ပြီးသား override ကို ထိန်းသိမ်းပါ။** Canonical score သို့မဟုတ် အသုံးပြုသူ၏ profile event တွင် `L`/`R` သတ်မှတ်ထားပါက ထိုတန်ဖိုးသည် အဓိကဆုံးဖြတ်ချက်ဖြစ်သည်။ မဖြစ်နိုင်သော ထပ်နေမှု ဖြစ်လာပါက ပြောင်းလဲဖုံးကွယ်မည့်အစား diagnostic ထုတ်ပေးရမည်။
2. **Limb ကို ဦးစွာ သတ်မှတ်ပါ။** Kick/bass drum ကဲ့သို့ ခြေထောက်ဖြင့်တီးသော hit များကို `foot` ဟု သတ်မှတ်ထားသည့် mapping မှ ရယူရမည်။ Pedal hi-hat ပိတ်ခြင်းကဲ့သို့ အထူး pedal action ကို event model က အတိအလင်း သီးခြားခွဲထားမှသာ လှုပ်ရှားစေရမည်။
3. **လက်အတွက် ဖြစ်နိုင်သော ရွေးချယ်စရာများကို ဖန်တီးပါ။** Hand hit တစ်ခုစီအတွက် သက်ဆိုင်ရာ profile က ခွင့်ပြုထားသော L/R ရွေးချယ်စရာများကို ဖန်တီးရမည်။ Dominant/lead hand နှင့် ကစားဟန်တို့သည် soft preference များသာ ဖြစ်ပြီး၊ hit အားလုံးကို အလိုအလျောက် လက်တစ်ဖက်တည်းသို့ သတ်မှတ်သည့် စည်းမျဉ်း မဖြစ်ရ။
4. **အနီးအနား hit များကို တွဲဖက်စဉ်းစားပါ။** Lookahead/lookbehind တွင် နောက်လာမည့် hit များနှင့် မကြာသေးမီက ဖြစ်ခဲ့သော hit များကို အသုံးပြုပြီး လက်အသုံးပြုမှုအစီအစဉ်၊ drum များအကြား ရွှေ့ပြောင်းမှု၊ ကြိုတင်ပြင်ဆင်ချိန်၊ လက်တစ်ဖက်တည်း ထပ်ခါတလဲလဲ အသုံးပြုမှု၊ လက်နှစ်ဖက်ဖြတ်ကျော်သည့် လမ်းကြောင်းနှင့် accent နှင့်ဆက်စပ်သော ဖြစ်နိုင်ခြေများကို အကဲဖြတ်ရမည်။ Kit layout မရှိပါက အကွာအဝေး/လမ်းကြောင်းကို အမှန်တကယ် သိရှိထားသကဲ့သို့ မတွက်ချက်ရ။
5. **ကန့်သတ်ချက်များနှင့် ဦးစားပေးချက်များကို ခွဲခြားပါ။** လက်တစ်ဖက်တည်းဖြင့် တစ်ချိန်တည်း၌ သီးခြား hit နှစ်ခု တီးရခြင်း၊ မဖြစ်နိုင်လောက်အောင် အချိန်တိုအတွင်း လက်တစ်ဖက်တည်းက ဝေးကွာသောနေရာနှစ်ခုသို့ ရောက်ရခြင်းတို့သည် hard conflict များဖြစ်သည်။ လက်နှစ်ဖက် အလှည့်ကျသုံးခြင်း၊ lead hand ကို ဦးစားပေးခြင်း၊ လှုပ်ရှားမှုကို တိုအောင်ထားခြင်းတို့သည် profile ပေါ်မူတည်သော soft preference များဖြစ်သည်။
6. **တည်ငြိမ်သော tie-break ကို အသုံးပြုပါ။** အမှတ်တူ ရွေးချယ်စရာများကို event ID နှင့် source order ဖြင့် ဆုံးဖြတ်ရမည်။ ပတ်ဝန်းကျင်၏ ကျပန်းသက်ရောက်မှု သို့မဟုတ် frame rate ကြောင့် assignment မပြောင်းလဲရ။
7. **ဆုံးဖြတ်၍မရပါက အသိပေးပါ။** မှန်ကန်သော assignment မရနိုင်ပါက hit ကို မဖျက်ရ။ `hand:null` နှင့် diagnostic ကို ပြန်ပေးပြီး Web/Drum Animation ဘက်တွင် ထင်ရှားသော fallback ကို ပြသရမည်။

ပထမအကောင်အထည်ဖော်မှုတွင် ရှင်းပြရလွယ်ကူသော deterministic rule/score-based planner ကို အသုံးပြုရမည်။ အနီးအနားရှိ ကန့်သတ်ထားသော event window တစ်ခုအတွင်း စုစုပေါင်း cost အနည်းဆုံးဖြစ်သည့် အစီအစဉ်ကို ရွေးချယ်ရမည်။ လက်တွေ့ကျသော sticking profile နှင့် reference clip များဖြင့် weight များကို ချိန်ညှိပြီးမှသာ ပိုမိုရှုပ်ထွေးသော optimizer ကို ထည့်သွင်းရမည်။ V1 အတွက် machine learning သို့မဟုတ် ပြင်ပလှုပ်ရှားမှုဒေတာ မလိုအပ်ရ။

## Stick လှုပ်ရှားမှုပုံစံ

Hit တစ်ခုစီအတွက် `prepare → downstroke → contact → rebound → recovery` ဟူသော ဆက်တိုက်အဆင့်များကို စီစဉ်ရမည်။ Contact သည် canonical score ၏ `strikeTime` နှင့် အတိအကျ ကိုက်ညီရမည်။ လှုပ်ရှားမှုကြိုတင်ပြင်ဆင်ခြင်းသည် ယခင် hit ၏ rebound/recovery နှင့် ထပ်နေနိုင်သော်လည်း၊ လက်တစ်ဖက်တည်း၏ သီးခြား contact နှစ်ခုကို ဖြစ်နိုင်သကဲ့သို့ မပြသရ။

Pose ကို တွက်ချက်ရာတွင် kit profile ထဲရှိ drum target point နှင့် စတင်/ပြန်လည်ရောက်ရှိမည့် pose ကို အသုံးပြုရမည်။ အောက်သို့ဆင်းသည့်လမ်းကြောင်း၊ stroke height၊ rebound အတိုင်းအတာနှင့် နောက် target သို့ ရွှေ့သည့်လှုပ်ရှားမှုတို့ကို event timeline မှ ရယူရမည်။ Strength တိုးလာသည်နှင့် stroke အတိုင်းအတာကို တဖြည်းဖြည်း တိုးစေသည့် ကနဦး mapping ကို အသုံးပြုနိုင်သော်လည်း၊ ၎င်းကို အမှန်တကယ် ရုပ်ပိုင်းဆိုင်ရာ တိုင်းတာချက်အဖြစ် မဖော်ပြရ။ Profile တစ်ခုတည်းအတွင်း အားပျော့သောနှင့် အားပြင်းသော hit နမူနာများကို reference clip များဖြင့် စစ်ဆေးပြီး mapping ကို ချိန်ညှိရမည်။ [2] [5]

`stateAt(t)` သည် stateful accumulator ကို အသုံးမပြုရ။ လှုပ်ရှားမှုတစ်ခုစီကို hit ၏ absolute time နှင့် profile parameter များမှ တိုက်ရိုက်တွက်ချက်ရမည်။ ထိုသို့ပြုလုပ်ခြင်းဖြင့် export ကို မတူညီသော frame rate ဖြင့် render လုပ်သည့်တိုင် အချိန်တူနေရာ၌ pose တူညီမည်။ Video စတင်ချိန်မတိုင်မီ ပြင်ဆင်ပြီးသား ဖြစ်ရမည့် hit များအတွက် အရင်ပုံရိပ်ကို ခန့်မှန်းပြသခြင်း မပြုရ။ ပထမ frame တွင် မပြည့်စုံသေးသော trajectory ကို နူးညံ့စွာ စတင်ရမည်။

## လူသားဆန်သော Timing နှင့် Dynamics

V1 ၏ ပုံဖော်မှုသည် canonical onset၊ duration နှင့် order ကို မပြောင်းလဲဘဲ ထိန်းသိမ်းရမည်။ Dynamic ဖော်ပြမှုကို score ၏ velocity/accent နှင့် pose အတိုင်းအတာ၊ ကြိုတင်ပြင်ဆင်ပုံတို့ဖြင့် ပြသရမည်။ ဤ Engine သည် audio ၏ gain သို့မဟုတ် sample ကို မပြောင်းလဲရ။

နောင်တွင် humanization ထည့်သွင်းပါက `profileId` နှင့် တည်ငြိမ်သော seed လိုအပ်ရမည်။ မူလသတ်မှတ်ချက်အနေဖြင့် ၎င်းကို ပိတ်ထားရမည်။ Timing ပြောင်းလဲရန် ရွေးချယ်စရာ ပေးပါက Video၊ Sound၊ Human Drumstick နှင့် Drum Animation အားလုံးသည် ပြောင်းလဲပြီးသား performance timeline တစ်ခုတည်းကို အတူအသုံးပြုရမည်။ Stick ၏ contact ကိုသာ အချိန်ရွှေ့ပြီး audio ကို score ၏ မူလအချိန်တွင် ထားခြင်းကို ခွင့်မပြုရ။ Microtiming သုတေသနတွင် စနစ်တကျဖြစ်သော ပုံစံများနှင့် ကျန်ရှိသည့် ကျပန်းအစိတ်အပိုင်းများကို ခွဲခြားဖော်ပြထားပြီး၊ groove ရလဒ်များသည်လည်း သုတေသနတစ်ခုနှင့်တစ်ခု ကွဲပြားသောကြောင့် အသုံးပြုသူအားလုံးအတွက် တူညီသော random offset ထည့်ရန် အကြောင်းပြချက် မရှိပါ။ [6] [7]

## အထူးအခြေအနေများနှင့် fallback

| အခြေအနေ | မျှော်မှန်းထားသော အပြုအမူ |
| --- | --- |
| တစ်ချိန်တည်းတွင် kick + snare | Mapping နှင့် profile က ခွင့်ပြုပါက foot နှင့် hand တို့က သီးခြားစီ တီးခတ်မည်။ Hand နှစ်ဖက်စလုံး၏ hit များရှိပါက L/R ကို အတူတကွ စီစဉ်မည်။ |
| Hand တစ်ဖက်တည်းအတွက် ထပ်နေသော hit နှစ်ခု | တစ်ခုကိုမျှ မပယ်ချပါနှင့်။ Assignment ကို ပြောင်းလဲနိုင်ခြင်းရှိမရှိ စစ်ဆေးပြီး မဖြစ်နိုင်ပါက diagnostic ထုတ်ပေးပါ။ |
| Double-stroke, paradiddle, flam, drag, roll | Upstream က သက်ဆိုင်ရာ strike event တစ်ခုစီနှင့် sticking order အဖြစ် ထုတ်ပေးထားမှသာ ကိုယ်စားပြုပါ။ Event တစ်ခုတည်းမှ grace hit ကို ကိုယ်တိုင်ဖန်တီးမထည့်ပါနှင့်။ [4] |
| Ghost note နှင့် accent | Score strength/articulation ကို ထိန်းသိမ်းပြီး profile ၏ mapping အရ pose အရွယ်အစားကို ပြောင်းလဲပါ။ Highlight စတင်ချိန်သည် တကယ့် strike နှင့် ကိုက်ညီရမည်။ |
| Hand တစ်ဖက်တည်းဖြင့် ဆက်တိုက်တီးခတ်ခြင်း | နောက်ထပ် contact သည် ဖြစ်နိုင်ပါက rebound မှ ဆက်လက်ဖြစ်ပေါ်သော motion ကို ထုတ်ပေးပါ။ L/R အလှည့်ကျတီးရန် မဖြစ်မနေ သတ်မှတ်မထားပါ။ |
| မသိသော MIDI သို့မဟုတ် role | အမည်တပ်ထားသော diagnostic ထုတ်ပေးပါ။ Hand/foot နှင့် highlight ကို ခန့်မှန်းမရွေးချယ်ပါနှင့်။ |
| ဒေတာအစီအစဉ် မှားယွင်းနေခြင်း | `scoreTime`၊ ထို့နောက် `sourceOrder`၊ `eventId` အလိုက် တည်ငြိမ်စွာ စီပါ။ Invalid time အတွက် diagnostic ထုတ်ပေးပါ။ |
| MIDI တစ်ခုတည်းကို profile များစွာတွင် မတူညီသော hand များသို့ mapping လုပ်ထားခြင်း | Profile ၏ mapping ကို အသုံးပြုပါ။ Global code တွင် လက် suffix ကို hard-code မလုပ်ပါနှင့်။ |
| အနာဂတ်တွင် 3D rendering ထည့်သွင်းခြင်း | တူညီသော event ID၊ timeline၊ limb/hand နှင့် trajectory contract ကို အသုံးပြုပါ။ 2D/3D တစ်ခုစီအတွက် သီးခြား hand ဆုံးဖြတ်ချက် မချပါနှင့်။ |

## အလုပ်အဆင့်များ

### အဆင့် 0 — ဆုံးဖြတ်ချက်များနှင့် contract

Canonical drum-hit schema၊ MIDI-to-instrument/limb mapping ကို တာဝန်ယူမည့်အဖွဲ့၊ velocity scale၊ profile owner၊ handedness/open/cross-handed default၊ sticking override ၏ အရင်းအမြစ်နှင့် MVP renderer ၏ pose format တို့ကို အတည်ပြုပါ။ ၎င်းတို့ထဲမှ တစ်ခုခု မရှိသေးပါက code ထဲတွင် လျှို့ဝှက်ယူဆချက် မထည့်ပါနှင့်။ အမည်တပ်ထားသော diagnostic/fallback ကို ဦးစွာ သတ်မှတ်ပါ။

**ပြီးစီးသတ်မှတ်ချက်:** Input/output contract ကို ရေးသားထားပြီး parent Drum Video Plan နှင့် Sound/Video timeline တို့တွင် event ID နှင့် onset ကိုက်ညီကာ owner ၏ မဖြေရှင်းရသေးသော ဆုံးဖြတ်ချက်များကို မှတ်တမ်းတင်ထားရမည်။

### အဆင့် 1 — canonical hit နှင့် constraint planner

Input validation၊ stable sorting၊ mapping၊ explicit sticking override၊ hand/foot assignment၊ တစ်ချိန်တည်းဖြစ်သော hit များနှင့် conflict diagnostics တို့ကို အကောင်အထည်ဖော်ပါ။ ဤအဆင့်တွင် pose animation မလုပ်ပါနှင့်။

**ပြီးစီးသတ်မှတ်ချက်:** Single hit များ၊ ပုံမှန် kick/snare/hat ပေါင်းစပ်မှု၊ left/right profile၊ explicit sticking၊ mapping မရှိခြင်း၊ တစ်ချိန်တည်းဖြစ်သော မဖြစ်နိုင်သည့် hit နှင့် အစီအစဉ်မှားနေသော hit များအတွက် unit test များ ရှိရမည်။ တူညီသော input ကို အကြိမ်ကြိမ်လုပ်ဆောင်သော်လည်း ဆုံးဖြတ်ချက် မပြောင်းရပါ။

### အဆင့် 2 — လှုပ်ရှားမှု trajectory

Prepare/downstroke/contact/rebound/recovery phase များကို absolute time အလိုက် ထုတ်ပေးပါ။ Strength/accent-to-motion mapping နှင့် kit target တည်နေရာတို့ကို configure လုပ်နိုင်အောင် ပြုလုပ်ပါ။ အလွန်မြင့်/နိမ့်သော သို့မဟုတ် teleport လုပ်သကဲ့သို့ ဖြစ်သော အကူးအပြောင်းများကို ရှာဖွေရန် geometry validator ထည့်ပါ။

**ပြီးစီးသတ်မှတ်ချက်:** နှေးကွေးသော၊ မြန်သော၊ ပျော့သော၊ ပြင်းသော၊ ဆက်တိုက်ဖြစ်သောနှင့် အချိန်နီးကပ်သော hit များ၏ test များတွင် contact အချိန်သည် score onset နှင့် ကိုက်ညီရမည်။ Trajectory ပြတ်တောက်မှုမရှိရပါ။ Seek/frame rate ပြောင်းလဲသော်လည်း timestamp တူလျှင် pose တူရမည်။

### အဆင့် 3 — Drum Animation နှင့် Video တို့နှင့် ချိတ်ဆက်ခြင်း

Human Drumstick ၏ hand/foot assignment၊ pose နှင့် highlight key/time တို့ကို Drum Animation သို့ ပေးပို့ပါ။ Video preview နှင့် export နှစ်ခုစလုံးတွင် timeline တစ်ခုတည်းနှင့် pose function တစ်ခုတည်းကို အသုံးပြုပါ။ Debug view တွင် hand အမည်၊ hit ID၊ strike line၊ phase နှင့် conflict တို့ကို ယာယီပြသပါ။

**ပြီးစီးသတ်မှတ်ချက်:** Fixture hit timeline တစ်ခုကို Engine တစ်ခုစီက ဖတ်ရှုပြီး Drum Animation ၏ highlight နှင့် Human Drumstick contact frame တို့သည် event ID/time တူညီရမည်။ Preview/export ၏ screenshot များကို နှိုင်းယှဉ်သည့် browser test ရှိရမည်။ [1]

### အဆင့် 4 — လက်တွေ့တီးခတ်မှု reference နှင့် ချိန်ညှိခြင်း

Groove/fill အတိုတစ်ခုတည်းကို ညာသန်သူနှင့် မတူညီသော sticking preference ရှိသူ အနည်းဆုံးတစ်ဦးစီဖြင့် မှတ်တမ်းတင်ပြီး annotation တွင် hit time၊ MIDI/role၊ L/R၊ strength နှင့် kit target တို့ကို မှတ်သားပါ။ Reference ကို လူတစ်ဦးတစ်ယောက်ကို တီးခတ်သူအားလုံးအတွက် စံအဖြစ် မယူဆပါနှင့်။ အဓိကရည်ရွယ်ချက်မှာ အလွန် teleport ဖြစ်သော၊ recovery အလွန်နှေးသော၊ hand တစ်ဖက်တည်းအတွက် မဖြစ်နိုင်သော overlap ရှိသော၊ dynamics နှင့် မကိုက်ညီသော pose များကို ရှာဖွေပြင်ဆင်ရန် ဖြစ်သည်။ Hand assignment နှင့် stroke/rebound ၏ မြင်ရပုံကို လူသား drum instructor တစ်ဦးဖြင့် စစ်ဆေးပါ။

**ပြီးစီးသတ်မှတ်ချက်:** Annotation ပါသော reference set နှင့် profile တစ်ခုစီအတွက် ဆုံးဖြတ်ချက်ရှင်းလင်းချက်ကို သိမ်းဆည်းထားပြီး တွေ့ရှိသော ချို့ယွင်းချက်တစ်ခုစီအတွက် regression test ရှိရမည်။ ဆေးဘက်ဆိုင်ရာ/ဒဏ်ရာကာကွယ်ရေး အာမခံချက် မပေးပါ။ [8] [9]

## လက်ခံစံနှုန်းများ

- Engine သည် MusicXML/MIDI ဖိုင်ကို ကိုယ်တိုင်ဖတ်ရှုမည်မဟုတ်ပါ။ Canonical drum hit နှင့် injected mapping တို့ကိုသာ အခြေခံပြီး ဆုံးဖြတ်ရမည်။
- Canonical hit၊ profile၊ seed နှင့် video time တူညီပါက pose၊ hand နှင့် highlight တို့ကို အမြဲတူညီစွာ ပြန်ပေးရမည်။
- Contact time သည် canonical onset နှင့် ကိုက်ညီရမည်။ V1 တွင် visual timing က score timing ကို မပြောင်းလဲရပါ။
- Manual sticking override ကို အလိုအလျောက် ပြောင်းလဲမည်မဟုတ်ပါ။ မဖြစ်နိုင်သည့် အခြေအနေကို diagnostic ဖြင့် ဖော်ပြရမည်။
- Hand နှင့် foot event များကို ခွဲခြားထားရမည်။ Foot hit တွင် `L/R` suffix မသတ်မှတ်ရပါ။
- Lookahead/lookbehind သည် hand ဆုံးဖြတ်ချက်နှင့် လှုပ်ရှားမှုကို ကြိုတင်စီစဉ်ရမည်။ Hit မတိုင်မီနှင့် hit ပြီးနောက် stick လှုပ်ရှားမှု ရှိရမည်။
- အဓိက PAS sticking fixture များကို upstream က hit အများအဖြစ် ပေးထားသည့်အခါ hand sequence မှန်ကန်ရမည်။ [4]
- ရွေးချယ်ထားသော profile တစ်ခုအတွင်း strength မြင့်/နိမ့်မှုအလိုက် လှုပ်ရှားမှုပမာဏ ကွဲပြားရမည်။ Velocity ကို အသံ၏ ရုပ်ပိုင်းဆိုင်ရာ ပမာဏဟု မယူဆရပါ။ [5]
- 24, 30, 60 fps နှင့် arbitrary `stateAt(t)` query များတွင် timestamp တူလျှင် ရလဒ်တူညီရမည်။
- Unknown mapping၊ simultaneous conflict၊ missing profile နှင့် invalid time တို့အတွက် အမည်တပ်ထားသော diagnostic ထုတ်ပေးရမည်။ Event များကို တိတ်တဆိတ် မပယ်ချရပါ။
- Preview၊ export၊ Drum Animation နှင့် အနာဂတ် 3D တို့သည် event timeline တစ်ခုတည်းကို အသုံးပြုရမည်။ [1]
- Annotated reference နှင့် drum educator review တို့ဖြင့် တကယ့်လူနှင့် ဆင်တူမှုကို စစ်ဆေးထားရမည်။ ကျန်းမာရေးဆိုင်ရာ safety claim မရှိရပါ။ [8] [9]

## MVP တွင် မပါဝင်သည့်အရာများ

ခန္ဓာကိုယ်တစ်ခုလုံးပါသော avatar/skeleton simulation၊ motion-capture မှ သင်ယူထားသော generative model၊ score တွင် မပါသော ornament များကို အလိုအလျောက်ထည့်ခြင်း၊ audio ကို ပြောင်းလဲခြင်း၊ humanize timing ကို default အနေဖြင့် ဖွင့်ထားခြင်း၊ မရှင်းလင်းသော notation ကို engine အတွင်း အဓိပ္ပာယ်ကောက်ခြင်း၊ R2 ပုံဆွဲခြင်းနှင့် video encode လုပ်ခြင်းတို့သည် ဤ MVP တွင် မပါဝင်ပါ။ ၎င်းတို့ကို ထည့်သွင်းရန် သီးခြား asset၊ ဒေတာ၊ ထုတ်ကုန်ဆိုင်ရာ ဆုံးဖြတ်ချက်များနှင့် sync contract လိုအပ်သည်။

## မဖြေရှင်းရသေးသော ဆုံးဖြတ်ချက်များ

- MVP အတွက် မည်သည့် default player profile ကို အသုံးပြုမည်နည်း။ Handedness၊ lead hand နှင့် open/cross-handed setup တို့ကို မည်သို့သတ်မှတ်မည်နည်း။
- Engine လိုအပ်သော kit target geometry နှင့် player pose ကို မည်သည့် asset/profile အရင်းအမြစ်မှ ရယူမည်နည်း။
- Score Engine က sticking/articulation ကို မည်သည့် schema ဖြင့် ပေးပို့မည်နည်း။ အပြည့်အဝ မပေးပို့နိုင်ပါက user override ကို မည်သည့် UI က ပေးမည်နည်း။
- `velocity/strength` ၏ တိကျသော scale က ဘာလဲ၊ accent/ghost note ကို canonical Score က မည်သို့ ခွဲခြားမည်နည်း။
- MVP rendering သည် hand/stick sprite သာ ဖြစ်မည်လား၊ သို့မဟုတ် လက်ရှိလူပုံ asset ကို လှုပ်ရှားစေမည့် pose rig ရှိသလား။
- နောင်တွင် humanization timing ကို အသုံးပြုသူက ဖွင့်မည်လား။ ဖွင့်မည်ဆိုပါက Sound Engine နှင့် မျှဝေမည့် transformed timeline ၏ contract က ဘာလဲ။

## ကိုးကားရင်းမြစ်များ

[1]: https://github.com/idetsminmh1995-spec/msharing0008/blob/26abaa15ad5f0fa9e087e59e0b59b99c3b2bfe26/Website/Video/Drum%20Video/plan/plan.md "Drum Video Plan, Section 8"
[2]: https://pmc.ncbi.nlm.nih.gov/articles/PMC7693443/ "Expertise-Related Differences in Cyclic Motion Patterns in Drummers: A Kinematic Analysis"
[3]: https://ae.vicfirth.com/education/beginner-drumset-lessons/beginner-drum-set-lessons-05/ "Vic Firth Beginner Drum Set Lesson: Rebound Stroke"
[4]: https://pas.org/rudiments/ "Percussive Arts Society International Drum Rudiments"
[5]: https://link.springer.com/rwe/10.1007/978-3-319-30808-1_110-1 "Movements, Timing, and Precision of Drummers"
[6]: https://online.ucpress.edu/mp/article/33/2/147/62748/Quantifying-Microtiming-Patterning-and-Variability "Quantifying Microtiming Patterning and Variability in Drum Kit Recordings"
[7]: https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0199604 "Groove in Drum Patterns as a Function of Rhythmic Properties and Listeners’ Attitudes"
[8]: https://www.sciencedirect.com/science/article/pii/S2351978915004552 "An Ergonomic Evaluation on the Set-up of the Modern Drum Kit for Filipino Drummers"
[9]: https://pmc.ncbi.nlm.nih.gov/articles/PMC9128529/ "Injury Prevention Considerations for Drum Kit Performance"
