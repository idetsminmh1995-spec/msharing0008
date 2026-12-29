# M Sharing Sound Engine — Product Direction and Implementation Plan

**Status:** Draft; implementation should wait until this plan is reviewed and accepted
**Scope date:** 2026-12-03
**Owner:** M Sharing
**Target package:** `Website/Sound/Sound Engine/`
**Evidence/documentation:** `Website/Sound/Sound Doc/`

---

## 0. Architecture contract — downstream of Notation Engine — approved 2026-12-06

Sound Engine is always downstream of Notation Engine. Notation Engine is the source of truth for MusicXML interpretation, semantic notation, exact score timing, and notation-derived playback meaning. Sound Engine consumes the documented public score/timing or host playback-plan contract and adapts it to SoundFont/backend audio output.

Sound Engine does **not** need its own Play/Pause/Stop buttons or standalone playback UI. A Web, Writer, or Video host owns user-facing controls and invokes the Sound Engine API. Any lifecycle methods in this package are consumer-facing control APIs, not a Sound Engine UI or a second product workflow.

For Drum Video, the same Notation Engine interpretation drives both the notation shown in the reserved Video Area and the audio event timing. Sound Engine must not parse MusicXML independently or invent a timing policy that conflicts with Notation Engine.

## 1. ရည်ရွယ်ချက်နှင့် ရွေးချယ်ထားသော ဦးတည်ချက်

M Sharing Sound Engine သည် Notation Engine မှ ထုတ်ပေးသော score/event/timing data ကို အသံအဖြစ်ဖွင့်ပေးမည့် သီးခြား audio component ဖြစ်သည်။ ပထမ SoundFont အဖြစ် **MuseScore General SF2** ကို အသုံးပြုရန် ရွေးထားပြီး SF2 asset ကို repository ထဲမထည့်ဘဲ Cloudflare R2 တွင်ထားမည်ဟု သတ်မှတ်ထားသည်။ Sound Engine သည် R2 မှ asset ကို လိုအပ်သလို load လုပ်ပြီး Notation Engine ၏ score data နှင့်ချိတ်ဆက်ကာ playback ပြုလုပ်မည်။

ဤစာတမ်းသည် planning-only ဖြစ်သည်။ SoundFont ကို R2 သို့တင်ခြင်း၊ R2 object များပြင်ဆင်ခြင်း၊ code ရေးခြင်း၊ package/library ရွေးချယ်ခြင်းတို့ကို ယခုအဆင့်တွင် မလုပ်ရသေးပါ။

## 2. Engine တစ်ခုချင်း၏ တာဝန်နယ်နိမိတ်

Notation Engine ၏ လက်ရှိ Plan အရ Notation Engine သည် SoundFont management၊ audio synthesis နှင့် playback ကို မလုပ်ရ၊ ထိုအရာများအပေါ် dependency မဖြစ်ရပါ။ ထို့ကြောင့် “Notation Engine အတွက် အသံထွက်ပေးခြင်း” ကို အောက်ပါ one-way consumer integration အဖြစ် အဓိပ္ပာယ်ဖွင့်ထားသည်—

```text
Host / Notation consumer
        │ Notation Engine public API မှ ScoreDocument နှင့် timing ကို ရယူ
        ▼
Sound Engine adapter (score → playback event mapping)
        ▼
SF2 synthesizer / audio backend
        ▼
စက်၏ audio output

R2 ── MuseScore General SF2 asset ──► Sound Engine asset loader
```

Sound Engine သို့မဟုတ် Sound adapter က Notation Engine ၏ documented public API ကို အသုံးပြုနိုင်သည်။ သို့သော် Notation Engine core က Sound Engine ကို import/ခေါ်ဆိုရန် မလိုအပ်စေရ။ ထိုသို့ထားခြင်းဖြင့် Notation Engine ကို audio မပါဘဲ test လုပ်နိုင်ပြီး အခြား consumer များကလည်း လွတ်လပ်စွာအသုံးပြုနိုင်မည်။ Direct dependency ပြောင်းလဲလိုပါက Notation Plan ကို သီးခြားပြန်လည်အတည်ပြုရမည်။

### Sound Engine ၏ ရည်ရွယ်ထားသော တာဝန်များ

- MuseScore General SF2 asset ၏ version/source/provenance ကိုမှတ်တမ်းတင်ပြီး runtime တွင် load/unload လုပ်ခြင်း။
- SF2 preset/program များကို score part/instrument များနှင့် mapping လုပ်ခြင်း။
- Note/chord event များကို audio note-on/note-off event များအဖြစ် ပြောင်းလဲပြီး မှန်ကန်သောအချိန်တွင် schedule လုပ်ခြင်း။
- Playback lifecycle/control API နှင့် load/playback diagnostics ပေးခြင်း။
- Synthesizer implementation ကို adapter နောက်ကွယ်တွင်ထားပြီး နောက်ပိုင်းတွင် ပြောင်းလဲနိုင်စေခြင်း။

### Sound Engine ၏ non-goals

- Score document, MusicXML parser/exporter, notation semantics, engraving/layout သို့မဟုတ် note-editing workflow များကို Sound Engine က ကိုင်တွယ်မည်မဟုတ်ပါ။
- UI/editor ကို Notation Engine အတွင်း မတည်ဆောက်ပါ။
- R2 credential/secret ကို browser bundle သို့မဟုတ် public client code ထဲ မထည့်ပါ။
- ပထမဗားရှင်းတွင် audio recording, audio export, realtime collaboration, video sync သို့မဟုတ် instrument family အားလုံးအတွက် preset mapping ကို ကတိမပေးပါ။

## 3. လက်ရှိ Notation Engine API နှင့် ဆက်စပ်သော အခြေအနေ

2026-12-03 ရက်နေ့တွင် စစ်ဆေးထားသော public model တွင် `ScoreDocument`, part/staff/measure/voice, note/rest/chord, `Pitch`, `WrittenDuration`, exact `TimingPosition` (`onsetPosition`), tuplet ratio နှင့် measure-level tempo ပါဝင်သည်။ `Part.instrument` တွင် လက်ရှိ name/family/transposition metadata ပါဝင်သော်လည်း SF2 bank/program preset mapping ကို မသတ်မှတ်ထားပါ။

ဤအချက်များသည် Sound adapter စတင်ရန် အခြေခံဖြစ်သော်လည်း playback contract အပြည့်အဝ အတည်ပြုပြီးပြီဟု မဆိုလိုပါ။

- Event များတွင် `onsetPosition` မရှိနိုင်သည်။ မရှိသော timing ကို Sound Engine က တိတ်တဆိတ် ခန့်မှန်းမည့်အစား mapping/diagnostic policy သတ်မှတ်ရမည်။
- Exact timing ကို audio-clock seconds အဖြစ်ပြောင်းရန် tempo/beat-unit policy လိုသည်။ Tempo သည် measure တွင်ရှိနိုင်သကဲ့သို့ direction အဖြစ်လည်းရှိနိုင်သည်။ Tempo change များ၏ precedence နှင့် score တစ်ခုလုံးအပေါ်သက်ရောက်ပုံကို fixture ဖြင့်သတ်မှတ်ရမည်။
- Notation model က written-to-concert transposition metadata ကို ဖော်ပြနိုင်သည်။ Playback သည် concert pitch ကို အသံထွက်မည်လား၊ written pitch ကို အသံထွက်မည်လားဆိုသည့် policy ကို အတည်ပြုရန်လိုသည်။
- Repeat/endings/segno/coda များ၏ semantic/navigation behavior သည် Notation Plan အရ ဆက်လက်လုပ်ဆောင်နေဆဲဖြစ်သည်။ ပထမ playback subset သည် linear measure order ကိုသာ ဖွင့်ပြီး မထောက်ပံ့သော navigation ကို diagnostic ဖြင့်ဖော်ပြရမည်။
- Grace notes, dynamics, articulations, ties နှင့် instrument-family behavior များကို feature တစ်ခုချင်းစီအလိုက် support/partial/deferred ဟုသတ်မှတ်ရမည်။

Notation Engine ၏ API/type များပြောင်းလဲသည့်အခါ Sound Engine သည် public entry point မှသာအသုံးပြုပြီး internal module path များကို dependency မလုပ်ရ။

## 4. MuseScore General SF2 နှင့် R2 asset စည်းမျဉ်း

MuseScore General SF2 ကို ပထမ SoundFont အဖြစ်ရွေးထားသည်။ မူရင်းတရားဝင် source တွင် SF2 file version 0.2.0 ဟုဖော်ပြထားသည်။ Asset ကို Git repository ထဲ commit မလုပ်ပါ။ အသုံးပြုသူ ရွေးထားသော R2 တည်နေရာမှာ bucket `msharing0008` နှင့် prefix `SoundEngine/` ဖြစ်ပြီး အဓိက object key သည် `SoundEngine/MuseScore_General.sf2` ဖြစ်သည်။ ZIP ကို local တွင်ဖြည်ပြီး `.sf2` ဖိုင်နှင့် license/source sidecar ဖိုင်များကို ထို prefix အောက်သို့ upload လုပ်ရန် ရည်ရွယ်ထားသည်။ Upload ကို အသုံးပြုသူကိုယ်တိုင် ပြုလုပ်မည်။ Implementation မစမီ access နှင့် delivery setting များကို အတည်ပြုရမည်—

- Exact edition/version, authoritative source/download record, file size နှင့် SHA-256 checksum.
- License/provenance/attribution နှင့် မိမိ၏ hosting/distribution ရည်ရွယ်ချက်အတွက် ခွင့်ပြုချက်ရှိ/မရှိ.
- Public သို့မဟုတ် private access policy, URL lifecycle နှင့် caching policy.
- Browser အသုံးပြုပါက CORS၊ range request/streaming လိုအပ်ချက်၊ fetch failure/retry/cancel behavior.
- SF2 ကို client ကတိုက်ရိုက်ရယူမည်ဆိုပါက public URL သို့မဟုတ် short-lived signed URL မည်သည်ကို အသုံးပြုမည်။ Secret key များကို client သို့ မပို့ရ။

License/provenance နှင့် access policy မပြီးမချင်း asset ကို public ဖြန့်ချိရန်၊ အခြားနေရာသို့ ကူးယူရန် သို့မဟုတ် license သင့်တော်သည်ဟု ကြေညာရန် မလုပ်ရ။ R2 ပေါ်က asset ကို ဤ Plan က မပြင်/မဖျက်ပါ။

## 5. အကောင်အထည်ဖော်မှုအဆင့်များနှင့် gate များ

### Phase 0 — Scope နှင့် dependency boundary ကို အတည်ပြုခြင်း

- Sound Engine ၏ one-way consumer/adapter role ကို လက်ခံအတည်ပြုရန်။
- ပထမ target runtime (browser, Node, သို့မဟုတ် နှစ်မျိုး) နှင့် playback ကိုခေါ်မည့် host ကို သတ်မှတ်ရန်။
- Notation core ကို audio-independent အဖြစ်ထားမည့်အချက်ကို လက်ခံရန်။

**Gate:** Plan ကို အတည်ပြုပြီး integration contract များကို သတ်မှတ်ပြီးမှ implementation စတင်ရန်။

### Phase 1 — SF2 provenance နှင့် R2 delivery contract

- MuseScore General SF2 ၏ version၊ license/provenance၊ checksum နှင့် asset metadata မှတ်တမ်းတင်ရန်။
- R2 object access, CORS, caching, URL/security နည်းလမ်းကို ဆုံးဖြတ်ရန်။
- Runtime config နှင့် asset fetch error contract ကို ရေးဆွဲရန်။

**Gate:** Asset တရားဝင်ရင်းမြစ်/အသုံးပြုခွင့်ကို မှတ်တမ်းတင်ပြီး deployment နည်းလမ်း လုံခြုံမှသာဆက်ရန်။

### Phase 2 — Synthesizer backend စမ်းသပ်ရွေးချယ်ခြင်း

- SF2 ဖွင့်နိုင်မှု၊ target runtime compatibility, license, maintenance, latency, memory/polyphony, instrument/program support ကို စံတူ fixture ဖြင့် နှိုင်းယှဉ်ရန်။
- Browser-first ဖြစ်ပါက Web Audio/WebAssembly နှင့် main-thread blocking/CORS ကို စမ်းသပ်ရန်။
- Library/backend ကို Plan/Doc တွင် အကြောင်းပြချက်နှင့်အတူ မှတ်တမ်းတင်ရန်။

**Gate:** Prototype က SF2 preset တစ်ခုဖြင့် deterministic test tone ထုတ်နိုင်ပြီး load time/memory ကို တိုင်းတာပြီးမှ backend ကိုရွေးရန်။

### Phase 3 — Score-to-playback event adapter

- Public `ScoreDocument` မှ playable note/chord event များကို ဖတ်ပြီး rest များကို အသံမထုတ်ရန်။
- Exact onset/duration/tuplet timing နှင့် tempo policy ကို သတ်မှတ်ထားသော event stream အဖြစ်ပြောင်းရန်။
- Pitch → MIDI/synth pitch၊ part/instrument → SF2 preset, tie/note-off, multiple voices/polyphony ကို fixture ဖြင့်စမ်းရန်။
- မရှိသော သို့မဟုတ် မထောက်ပံ့သော timing, instrument, navigation နှင့် notation data များအတွက် တည်ငြိမ်သော diagnostic ပေးပြီး မူရင်း score ကို မပြောင်းလဲစေရ။

**Gate:** Hand-authored score fixtures အတွက် expected event list နှင့် schedule time များကို တိတိကျကျအတည်ပြုရမည်။

### Phase 4 — Playback lifecycle နှင့် host integration

- Load, ready, play, pause/resume, stop နှင့် seek လိုအပ်ချက်များကို စတင်မီ scope အဖြစ်အတည်ပြုရန်။
- Audio context/synth resource lifecycle, repeated play, failure/cancel နှင့် user-visible status/error boundary ကို သတ်မှတ်ရန်။
- Notation consumer/host က Sound Engine ကိုခေါ်သုံးသည့် integration test တည်ဆောက်ရန်; Notation core တွင် audio dependency မထည့်ရန်။

### Phase 5 — Verification နှင့် release evidence

- Unit tests များကို fake/mock synth ဖြင့်လုပ်နိုင်စေပြီး ပုံမှန် CI/test run အတွက် R2 credential သို့မဟုတ် SF2 download မလိုစေရ။
- Integration smoke test အတွက် သီးခြား opt-in config ဖြင့် R2 asset ကို အသုံးပြုရန်။
- Asset loading error, unsupported event diagnostics, deterministic event mapping, cleanup, memory/polyphony နှင့် target-device latency ကိုတိုင်းတာရန်။
- Measurable load-time, memory, polyphony နှင့် scheduling/latency budget များကို prototype measurement ပြီးမှ သတ်မှတ်ပြီး Doc တွင်ရလဒ်မှတ်တမ်းတင်ရန်။

## 6. လက်ခံမှုစံနှုန်း (ပထမ release subset)

Sound Engine v0.1 ကို အကန့်အသတ်ရှိသော playback subset အဖြစ်သာ သတ်မှတ်နိုင်ရန် အောက်ပါအချက်များလိုအပ်သည်—

1. Notation Engine ကို Sound/audio dependency မပါဘဲ build/test လုပ်နိုင်ခြင်း; Sound Engine သည် supported public Notation API ကိုသာအသုံးပြုခြင်း။
2. MuseScore General SF2 version/source/license/checksum နှင့် R2 delivery config ကို မှတ်တမ်းတင်ထားခြင်း; client ထဲတွင် secret မပါခြင်း။
3. Note/rest/chord, exact timing/tuplet, tempo, pitch/instrument mapping အတွက် owned fixtures နှင့် deterministic expected playback-event tests ရှိခြင်း။
4. Repeats/navigation, unsupported tempo, missing onset, unmapped preset စသည့် case များကို သတ်မှတ်ထားသလို diagnostic ပေးခြင်း; silent incorrect playback မဖြစ်ခြင်း။
5. Mock backend ဖြင့် offline test အောင်မြင်ခြင်း၊ asset/backend failure များကို ခန့်မှန်းနိုင်သည့် error အဖြစ် ပြန်ပေးခြင်း၊ stop/unload လုပ်ရာတွင် resource မကျန်ခြင်း။
6. Browser/device performance claim တစ်ခုချင်းစီအတွက် တိုင်းတာချက်နှင့် target environment ကို Doc တွင်ဖော်ပြထားခြင်း။

ဤစံနှုန်းများပြည့်မီခြင်းသည် MuseScore General အားလုံးကို အပြည့်အဝတုပြီးကြောင်း၊ notation/tempo/navigation အားလုံး support ဖြစ်ကြောင်း သို့မဟုတ် production-ready ဖြစ်ကြောင်း မဆိုလိုပါ။

## 7. လက်ရှိဖွင့်ထားသော ဆုံးဖြတ်ချက်များ

- ပထမ target runtime နှင့် အသုံးပြုမည့် host/application.
- API ပုံစံ—Sound-side `playScore(score, options)` လား၊ consumer မှပေးသော normalized playback event stream လား။
- SF2 synthesizer/backend နှင့် ၎င်း၏ license/maintenance ဆုံးဖြတ်ချက်။
- SF2 R2 object ကို public URL သို့မဟုတ် signed URL ဖြင့်ပေးမည်လား၊ range loading လိုအပ်မလား။
- Instrument/preset default mapping နှင့် written-pitch/concert-pitch policy။
- ပထမ release တွင် tempo changes, ties, dynamics, repeats နှင့် seek ကို မည်မျှ support လုပ်မည်။
- Latency, SF2 load time, memory နှင့် polyphony အတွက် measured budget များ။

---

## 8. လုပ်ငန်းစဉ်နှင့် ပြောင်းလဲမှုထိန်းချုပ်ခြင်း

1. ဤ Plan ၏ scope, ဖွင့်ထားသော ဆုံးဖြတ်ချက်များနှင့် acceptance criteria များကို implementation မစမီ အတည်ပြုရန်။
2. အတည်ပြုမပြီးမချင်း Sound Engine implementation၊ dependency/library တပ်ဆင်ခြင်း သို့မဟုတ် R2 object ပြင်ဆင်ခြင်း မလုပ်ရန်။
3. Phase တစ်ခုစီကို သီးခြားလုပ်ဆောင်ပြီး လိုအပ်သော Sound Engine code/test/fixture များသာ ပြင်ဆင်ရန်။
4. စမ်းသပ်မှု၏ အမှန်တကယ်ရလဒ်ကို `Website/Sound/Sound Doc/` တွင် မှတ်တမ်းတင်ရန်။ Notation Engine ဖိုင်များပြင်ရန်လိုပါက Notation ၏ သီးခြားအတည်ပြုမှုနှင့် change-control ကို အရင်ဆောင်ရွက်ရန်။
5. ကန့်သတ်ချက်များနှင့် မထောက်ပံ့သော behavior များကို မှတ်တမ်းတင်ပြီးမှသာ phase ကို complete ဟု သတ်မှတ်ရန်။

## 9. Verified implementation update — 2026-12-03

The owner explicitly authorized continuing after the R2 token connection. The three selected assets are now uploaded and verified in bucket `msharing0008`:

- `SoundEngine/Model 1/MuseScore_General.sf2` — 215,614,036 bytes.
- `SoundEngine/Model 2/FluidR3_GM.sf2` — 148,398,306 bytes.
- `SoundEngine/Model 3/MS Basic.sf3` — 51,278,610 bytes.

The source SHA-256 values and R2 ETags are recorded in `Website/Sound/Sound Doc/R2-Assets.md`. The managed public domain returned HTTP 200 and the expected byte count/content type for every object. The temporary authenticated multipart transfer Worker and local transfer server were removed after verification.

The initial one-way integration is implemented in `Website/Sound/Sound Engine/`. It imports the Notation Engine package boundary, provides the three-model registry and credential-free R2 loader, maps exact `ScoreDocument` note/chord timing into deterministic note-on/note-off events, handles tuplets, tempo, transposition, program defaults, percussion channel 10, and lifecycle injection through `SoundBackend`. Missing onset positions produce `MISSING_EVENT_ONSET`; the adapter does not guess timing. Offline Sound Engine tests and the full Notation Engine verification suite pass.

This implementation does not claim a concrete SF2 decoder or WebAudio backend: those remain the Phase 2 backend choice and Phase 4 host lifecycle work. The Sound Engine core remains audio-independent and the Notation Engine does not import it.

## 10. Verified Phase 2 backend update — 2026-12-05

Phase 2 selected `spessasynth_lib` 4.4.12 with `spessasynth_core` 4.4.15 as the browser-first backend prototype. The package is Apache-2.0 licensed and provides an AudioWorklet-based `WorkletSynthesizer` with SoundFont loading through `soundBankManager.addSoundBank()`, program/note methods, and audio-clock scheduling. `SpessaSynthBrowserBackend` implements the existing injected `SoundBackend` contract; the Notation Engine remains audio-independent. The host must serve and register the library's `spessasynth_processor.min.js` worklet asset.

The alternatives were not selected for this phase because WebAudioFontPlayer requires an `sf2-json` conversion pipeline instead of directly consuming the R2 SF2/SF3 objects, while Csound browser is a general WebAssembly/WebAudio synthesis runtime rather than a direct SoundFont backend. Both remain replaceable behind the same boundary if later requirements change.

The Phase 2 gate is satisfied by `DeterministicToneBackend`, an offline fixture that produces a reproducible PCM tone, preserves program/timing data, rejects empty or unloaded banks, enforces a 64-voice limit, and verifies cleanup. Sound Engine tests pass 10/10. The measured fixture results are 0.506 ms load-call time, 5,032 bytes observed Node heap delta, and 0.464 ms to schedule 64 note-on events with the 65th active note rejected. These are contract/overhead measurements, not browser SoundFont decode claims.

Browser AudioWorklet startup, actual SF2/SF3 parsing and decoded memory, first-note latency, and device-specific sustained polyphony still require the documented opt-in browser/R2 smoke path. Those measurements and pause/resume/seek lifecycle work remain Phase 4/5 scope.

## 11. Verified Phase 3 score-to-playback update — 2026-12-05

Phase 3 completes the linear score-to-playback adapter subset. The adapter maps public `ScoreDocument` note/chord events, ignores rests, supports multiple voices, applies tuplets and per-tone ties, maps instrument-family programs and percussion channel 10, and preserves the one-way Notation Engine boundary.

The timing implementation now accumulates elapsed seconds by measure using the public meter semantics `beats / beatUnit`. Later measure tempo changes therefore affect only their own measure and following events. Navigation directions and repeat/ending barlines produce `UNSUPPORTED_NAVIGATION`; Notation Engine unpitched percussion events now map to deterministic General MIDI drum keys (using declared percussion instrument names first and standard display-position fallbacks), while unmapped events produce `UNSUPPORTED_PERCUSSION_MAPPING` without mutating the source score.

The Phase 3 gate is verified by hand-authored fixtures for polyphonic voices/chords, rests, tempo changes, tuplets, ties, navigation diagnostics, unpitched diagnostics, and immutability. Sound Engine tests pass 13/13. Repeat traversal, dynamics, articulations, grace-note stolen-time rendering, complete instrument preset catalogs, and host lifecycle remain intentionally outside this phase and are recorded in `Website/Sound/Sound Doc/Phase-3-Playback-Adapter.md`.

## 12. Phase 4 progress update — repeat traversal and dynamics — 2026-12-05

The first Phase 4 slice is implemented in the existing score-to-playback adapter without changing the Notation Engine boundary. Forward barlines establish a repeat start, backward barlines traverse the segment again for the declared `times` count (or two total passes when omitted), and the common numbered-ending subset is filtered by traversal pass. Repeated measures are emitted with new cumulative playback times, and supported repeat/ending barlines are no longer reported as `UNSUPPORTED_NAVIGATION`.

Standard dynamic direction values are rendered as deterministic normalized note-on velocities. The mapping covers the standard `pppp`–`ffff` family and common accents (`sf`, `sfp`, `sfz`, `fz`, `rfz`, and related values); the current value persists until another dynamic mark. Unknown dynamic text produces `UNSUPPORTED_DYNAMIC` rather than silently changing playback. Owned fixtures verify repeat timing and dynamic velocities. The Sound Engine suite now passes 15/15 and the Notation Engine verification remains 144 passed, 10 TODO, 0 failed.

This slice does not yet claim segno/coda graph traversal, nested or irregular repeat graphs, crescendo/diminuendo hairpins, articulation-specific synthesis, or the Phase 4 host lifecycle requirements (load/ready/play/pause/resume/stop/seek and cancellation/status boundaries).

## 13. Phase 5 progress update — verification and release evidence — 2026-12-05

The offline Phase 5 gate now includes deterministic R2 loader contract tests for HTTP failure, expected-byte-size mismatch, abort-signal forwarding, and credential-free URL construction. It also verifies that a backend load failure does not leave `SoundEngine.model` marked as loaded. These fixtures do not require R2 credentials or SoundFont downloads and are run by the normal `npm test` command.

The opt-in `npm run smoke:r2` command remains the live integration gate: with `SOUND_ENGINE_R2_SMOKE=1`, it downloads each of the three public R2 objects, parses the bank metadata through `spessasynth_core` with sample data disabled, and reports byte count, preset count, and elapsed load time. Offline deterministic backend measurements remain contract/overhead measurements only; no browser/device latency or decoded-memory claim is made without a target-browser run.

The live gate passed on 2026-12-05: MuseScore General loaded 215,614,036 bytes with 309 presets in 5,952.7 ms; FluidR3 GM loaded 148,398,306 bytes with 189 presets in 6,085.0 ms; and MS Basic loaded 51,278,610 bytes with 309 presets in 6,349.9 ms. The smoke parser used `sampleData: false`, so these results verify public R2 delivery and SoundFont metadata parsing only.

## 14. Remaining work register — checked against GitHub `main` — 2026-12-05

After fetching and inspecting `origin/main` at `fd754bc9`, the Sound Engine backlog is recorded as follows. The current implementation now includes an injected lifecycle controller with `ready`, `playing`, `paused`, `stopped`, and `error` states plus repeated play, pause/resume, stop, and seek behavior over the deterministic event timeline.

- Segno/coda target resolution, D.S./D.C. traversal, nested/irregular repeat graphs, and complex ending graphs remain unsupported.
- Crescendo/diminuendo hairpins, articulation-specific timing/velocity behavior, grace-note stolen-time scheduling, and richer dynamic interpolation remain unsupported.
- Complete SF2 preset/bank catalogs, explicit program/bank metadata in the Notation public model, and richer percussion instrument mapping remain incomplete.
- Browser-specific AudioContext user-gesture activation, real AudioWorklet ready/cancel/end-of-timeline status, and target-browser lifecycle measurements remain incomplete; the first Drum Video host connection is now implemented below.
- Decoded sample-memory, first-note latency, sustained-polyphony, and target-device performance measurements remain required for final release evidence; Node fixture and `sampleData: false` smoke results are not substitutes.

## 15. Drum Video host audio connection — started 2026-12-06

The Drum Video Preview now calls the Sound Engine from the Web host using the same `ScoreDocument` produced by the Notation Engine preview adapter. The host lazily creates an `AudioContext`, loads the selected R2 SoundFont through `R2SoundFontLoader`, registers `spessasynth_processor.min.js`, and invokes the Sound Engine lifecycle from the existing Preview Play/Pause/timeline controls. The browser bundle and worklet are served from `Website/Web/Web/`, while Sound Engine remains the owner of audio scheduling and SoundFont adaptation.

Unpitched percussion events are translated to General MIDI drum keys so standard Drum MusicXML can be heard on channel 10. The default UI Sound Model labels map to MuseScore General, FluidR3 GM, and MS Basic respectively. This is a Preview audio slice: final encoded video composition/download, end-of-score UI behavior, browser performance measurements, and full percussion catalog coverage remain open.


## 16. Authorized browser host integration — Notation Editor

**Authorization:** The user requested on 2026-12-05 that the Notation Editor workspace be built as Writer Engine UI and connected to Notation Engine and Sound Engine. This authorizes a narrow browser-consumer/runtime delivery slice; it does not authorize changing the audio-independent Notation Engine boundary or adding R2 credentials/assets to Git.

- The Web host must instantiate Sound Engine through its public API and pass a Notation Engine `ScoreDocument`; Sound Engine remains responsible for loading the selected model, mapping playback events, and delegating to its browser backend.
- The compiled browser module graph and `spessasynth_processor.min.js` must be shipped under `Website/Web/Web/` through a repeatable build/synchronization command and checked against the package source/build output.
- No SoundFont download starts automatically. Loading occurs only after the user activates the Editor's Load Sound action and the page exposes model/load/backend/error state. MuseScore General SF2 is 215,614,036 bytes; do not hide that network/data cost.
- Play/Stop are within this host integration. Pause/resume, seek, notation-cursor synchronization, recording/export, and broad instrument/preset compatibility remain outside the first slice.
- The R2 model registry and public URL remain Sound Engine-owned. No R2 keys, SF2/SF3 data, or SoundFont redistribution are added to the repository.


### Notation Editor browser host implementation status — 2026-12-06

**Implemented and verified for static bundle/runtime contracts.** `web:sync` builds the public Sound Engine browser bundle at `Website/Web/Web/sound-engine.js`, copies the exact pinned SpessaSynth processor worklet to the flat Web asset root, and writes `sound-engine-manifest.json` with a SHA-256. `npm test` passes all 22 Engine/browser tests, including no-unresolved-import and worklet hash parity assertions. The Web host uses the public model registry/loader/backend/Engine exports and only initiates loading after the user selects **Load Sound**. See `Website/Sound/Sound Doc/DOC.md` and `Website/Web/Web Doc/DOC.md`.

Actual R2 model fetch/decode, browser AudioWorklet startup, device-specific latency/memory/polyphony, and audible Play/Stop testing remain opt-in smoke work because loading the public SoundFont has a significant user-visible data cost (up to 215,614,036 bytes for the default model). No SoundFont or secret is in the repository.


## 17. Notation timeline connection and Sound Engine completion — 2026-12-08

The Sound Engine now consumes the Notation Engine's public
`buildPlaybackTimeline()` for real `ScoreDocument`s. The timeline owns exact
tick timing, tempo events, repeats, navigation, tie merging and grace-note
stolen time; Sound Engine maps its notes to note-on/note-off events and
applies instrument program/channel resolution, dynamics, articulations and
grace-note scheduling.

- `Instrument.midiProgram`, `midiBank` and `midiChannel` are now part of the
  Notation public model, parsed from MusicXML `<midi-instrument>` values.
- Sound Engine resolves the score instrument (not a stale part-level field),
  uses the declared MIDI program first, and otherwise falls back to a name or
  family profile.
- Articulations affect playback duration and velocity: staccato halves,
  staccatissimo shortens to 35%, accents raise velocity, marcato raises both.
- D.C./D.S./Fine/To Coda navigation and grace-note lead-in come from the
  Notation timeline rather than a second traversal implementation.
- Legacy synthetic fixtures remain supported through the adapter path; real
  scores take the timeline path. Sound Engine tests pass 26/26 and Notation
  tests pass 118/118.

Remaining work is the browser-only evidence layer: decoded sample memory,
first-note latency, sustained polyphony, target-device measurements, and
complete SF2 bank/preset catalogs. Hairpin interpolation is not represented in
the current score model.


## 18. Hairpins and MIDI banks — 2026-12-08

- MusicXML wedge directions are now part of the Notation score model. Sound
  Engine converts a crescendo/diminuendo span into a linear velocity ramp,
  using the dynamic at the start and the dynamic at the stop as endpoints.
- `PlaybackEvent.bank` carries the declared MIDI bank. The browser backend
  emits CC 0/32 before the program change, so a banked preset is selected
  instead of the bank-0 default.
- Sound Engine tests pass 28/28; Notation tests pass 119/119.


## 19. End-of-timeline status and full GM name catalog — 2026-12-08

- `SoundEngineStatus` now includes `ended`; `SoundEngine` exposes
  `onStatusChange` and `onEnded`, and `status`/`positionSeconds` resolve the
  end of the scheduled timeline without a host polling loop.
- Instrument-name fallback now searches the Notation Engine's complete
  `GM_PROGRAM_NAMES` table after the curated aliases, so an ordinary GM name
  selects its declared program even when the file carries no `<midi-program>`.
- Sound Engine tests pass 30/30; Notation tests pass 119/119.


## 20. Load cancellation and host end-of-score — 2026-12-08

- `SoundEngine.load()` accepts an `AbortSignal`, forwards it to the R2 loader,
  checks it again before backend loading, and returns to `idle` on
  cancellation instead of reporting a false error or a loaded model.
- The Drum Video host passes `onEnded`, so the Preview returns to its Play
  state, clears its timer and resets the timeline when the score ends.
- Sound Engine tests pass 31/31; Notation tests pass 119/119.


## 21. Notation repeat endings — 2026-12-08

`buildPlaybackTimeline()` now expands MusicXML first/second endings by repeat
pass. The Sound Engine receives the already-filtered occurrences, so the first
ending is not heard on the final pass and the second ending is heard after it.
Sound Engine tests remain 31/31; Notation Engine tests are 128/128.


## 22. Navigation marks from the Notation timeline — 2026-12-08

MusicXML segno/coda/D.C./D.S./Fine/To Coda controls now come from the
Notation Engine's parsed navigation model. Sound Engine receives the expanded
timeline, including D.S. al Coda and D.C. al Fine. Sound Engine tests remain
31/31; Notation Engine tests are 132/132.

**Single public notation boundary (2026-12-27):** The canonical Notation Engine is the single public Notation Engine; no legacy notation engine is a supported dependency.

## 23. Current repository delivery status — 2026-12-29

This section supersedes earlier R2 delivery statements for the current implementation. The Sound Engine now uses `RepoSoundFontLoader` and the committed repository manifest at `Website/Sound/Sound Engine/assets/soundfonts/manifest.json`. Only the license-verified MuseScore General SF2 asset is active; FluidR3 GM and MS Basic remain historical/unselected because their binaries and repository license evidence were not added.

The loader resolves same-origin relative paths, supports streamed progress and cancellation, validates exact bytes, and verifies SHA-256 before handing bytes to the injected backend. Browser hosts do not fetch a SoundFont during page render; loading is explicit and remains downstream of the public Notation Engine score/timeline contract. The Notation Engine remains pure and independent of Sound Engine.

Stage 3 end-to-end verification is recorded in `Website/Sound/Sound Doc/Phase-3-End-to-End-Playback.md`. The Sound Engine suite passed 81/81 with a generated fixture covering repository load, Notation timeline conversion, and backend scheduling. Historical R2 measurements remain provenance records only; they are not the active runtime delivery path.

The remaining release decision is deployment architecture: the 215.6 MB Git LFS asset exceeds the 25 MiB Cloudflare Pages/Workers static-asset limit. Production publication must either provide an approved same-origin large-file route that can serve the repository/LFS asset or revise the static deployment requirement. No R2 object was deleted or modified by this migration.
