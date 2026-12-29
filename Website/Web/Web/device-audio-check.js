import { RepoSoundFontLoader, SoundEngine, SpessaSynthBrowserBackend } from "./sound-engine.js?v=bfd90942fe43";

const runButton = document.querySelector("[data-run]");
const copyButton = document.querySelector("[data-copy]");
const status = document.querySelector("[data-status]");
const output = document.querySelector("[data-result]");

const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const score = {
  schemaVersion: 1,
  id: "device-audio-check",
  title: "Device audio check",
  parts: [{
    id: "part",
    name: "Piano",
    instrument: { name: "Piano", family: "keyboard" },
    staves: [{
      id: "staff",
      name: "Staff",
      measures: [{
        id: "m1",
        number: 1,
        meter: { beats: 4, beatUnit: 4 },
        clef: { sign: "G", line: 2 },
        keySignature: { fifths: 0, mode: "major" },
        tempo: { beatsPerMinute: 120, beatUnit: 4 },
        voices: [{ id: "voice", events: [{
          kind: "note",
          id: "n1",
          duration: { numerator: 1, denominator: 1 },
          onsetPosition: { numerator: 0, denominator: 1 },
          pitch: { step: "C", alter: 0, octave: 4 },
        }] }],
      }],
    }],
  }],
};

const peakOf = (analyser) => {
  const samples = new Uint8Array(analyser.fftSize);
  analyser.getByteTimeDomainData(samples);
  let peak = 0;
  for (const value of samples) peak = Math.max(peak, Math.abs(value - 128) / 128);
  return peak;
};

const runCheck = async () => {
  runButton.disabled = true;
  copyButton.disabled = true;
  status.textContent = "Preparing audio...";
  const result = {
    startedAt: new Date().toISOString(),
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    hardwareConcurrency: navigator.hardwareConcurrency,
    deviceMemoryGb: navigator.deviceMemory ?? null,
    devicePixelRatio: window.devicePixelRatio,
    screen: { width: screen.width, height: screen.height },
    audio: {},
    lifecycle: {},
  };
  let context = null;
  let originalConnect = null;
  try {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) throw new Error("BROWSER_AUDIO_UNAVAILABLE");
    context = new AudioContextConstructor({ latencyHint: "interactive" });
    result.audio.stateBeforeResume = context.state;
    await context.resume();
    result.audio.state = context.state;
    result.audio.sampleRate = context.sampleRate;
    result.audio.baseLatencySeconds = context.baseLatency ?? null;
    result.audio.outputLatencySeconds = context.outputLatency ?? null;
    result.audio.outputTimestamp = context.getOutputTimestamp?.() ?? null;

    const analyser = context.createAnalyser();
    analyser.fftSize = 2048;
    const sink = context.createGain();
    sink.gain.value = 0;
    analyser.connect(sink);
    sink.connect(context.destination);
    originalConnect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function connect(destination, ...rest) {
      const connected = originalConnect.call(this, destination, ...rest);
      if (destination === context.destination && this !== sink && this !== analyser) {
        try { originalConnect.call(this, analyser); } catch {}
      }
      return connected;
    };

    const loader = new RepoSoundFontLoader();
    const backend = new SpessaSynthBrowserBackend(context, {
      workletUrl: new URL("./spessasynth_processor.min.js", import.meta.url),
    });
    const engine = new SoundEngine(loader, backend);
    status.textContent = "Loading the SoundFont...";
    const loadStart = performance.now();
    await engine.load("muse-score-general");
    result.loadMs = performance.now() - loadStart;

    status.textContent = "Measuring the first sound...";
    const playStart = performance.now();
    engine.play(score);
    let firstSoundMs = null;
    let sustainedPeak = 0;
    while (performance.now() - playStart < 1200) {
      const peak = peakOf(analyser);
      sustainedPeak = Math.max(sustainedPeak, peak);
      if (firstSoundMs === null && peak > 0.005) firstSoundMs = performance.now() - playStart;
      await sleep(20);
    }
    result.firstSoundMs = firstSoundMs;
    result.sustainedPeak = sustainedPeak;

    status.textContent = "Checking pause, resume and seek...";
    engine.pause();
    const pausedStatus = engine.status;
    const pausedPosition = engine.positionSeconds;
    await sleep(300);
    const pausedPositionAfterWait = engine.positionSeconds;
    engine.resume();
    await sleep(200);
    const resumedPosition = engine.positionSeconds;
    engine.seek(0.25);
    result.lifecycle = {
      pausedStatus,
      pausedPosition,
      pausedPositionAfterWait,
      frozen: Math.abs(pausedPositionAfterWait - pausedPosition) < 1e-9,
      resumedPosition,
      seekPosition: engine.positionSeconds,
    };
    engine.stop();
    result.lifecycle.stoppedStatus = engine.status;
    result.ok = true;
  } catch (error) {
    result.ok = false;
    result.error = error?.message || String(error);
  } finally {
    if (originalConnect) AudioNode.prototype.connect = originalConnect;
    try { await context?.close(); } catch {}
  }
  output.textContent = JSON.stringify(result, null, 2);
  copyButton.disabled = false;
  status.textContent = result.ok ? "Check complete. Copy the JSON." : "Check failed. Copy the JSON for the error.";
  runButton.disabled = false;
};

runButton.addEventListener("click", () => { void runCheck(); });
copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(output.textContent);
    status.textContent = "Copied.";
  } catch {
    status.textContent = "Copy failed; select the JSON manually.";
  }
});
