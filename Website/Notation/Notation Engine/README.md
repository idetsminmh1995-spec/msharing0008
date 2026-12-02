# M Sharing Notation Engine

ဤ folder သည် M Sharing ၏ ကိုယ်ပိုင် Notation Engine အသစ်၏ source root ဖြစ်သည်။

လက်ရှိ implementation ကို အစမှ ပြန်တည်ဆောက်မည်။ လုပ်ဆောင်ရမည့် scope၊ phase gates နှင့် definition of done ကို [Notation Plan](../Notation%20Plan/PLAN.md) တွင် ထိန်းသိမ်းထားသည်။

Core v1 တွင် MusicXML parser foundation၊ instrument-neutral score model၊ geometry/layout၊ SVG renderer၊ public API နှင့် reproducible verification ကို အဆင့်လိုက် တည်ဆောက်မည်။

## လုပ်ဆောင်ချက် စစ်ဆေးခြင်း

Node.js 20+ နှင့် npm ကို အသုံးပြုပါ။

```sh
npm ci --ignore-scripts
npm run verify
npm run benchmark
```

`verify` သည် strict TypeScript check၊ format policy စစ်ဆေးမှု၊ test suite နှင့် private package အဖြစ် ထုတ်ပိုးနိုင်မှု/API compatibility စစ်ဆေးမှုများကို လုပ်ဆောင်သည်။ `benchmark` သည် representative synthetic score 100/1,000/5,000 event များအတွက် parse → engrave → layout → SVG pipeline နှင့် full relayout ကို တိုင်းတာသည်။ Benchmarks များသည် CI အတွင်း hardware-independent pass/fail gate မဟုတ်ဘဲ DOC.md တွင် သတ်မှတ်ထားသော reference environment ပေါ်က performance budget များနှင့် နှိုင်းယှဉ်ရန်ဖြစ်သည်။

Engine သည် လက်ရှိတွင် private ဖြစ်သည်။ `release:check` သည် publish မလုပ်ဘဲ local tarball preview ဖြင့် public runtime/type entry points နှင့် package contents ကိုစစ်ဆေးသည်။ SVG သည် vector, self-contained, aspect-ratio ထိန်းသိမ်းသည့် print input ဖြစ်ပြီး PDF generation သို့မဟုတ် printer/color-management fidelity ကို မဆိုလိုပါ။ Accessibility သည် SVG အမည်/ဖော်ပြချက်နှင့် DOM reading order အတွက်ဖြစ်ပြီး full semantic music-score narration သို့မဟုတ် screen-reader note-by-note navigation ကို မဆိုလိုပါ။
