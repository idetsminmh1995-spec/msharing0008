import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';

const packageRoot = fileURLToPath(new URL('..', import.meta.url));
const root = normalize(join(packageRoot, '../../Web/Web'));
const model = process.env.SOUND_ENGINE_BROWSER_MODEL ?? 'ms-basic';
const chromiumBin = process.env.CHROMIUM_BIN ?? '/usr/bin/chromium';
const cpuThrottle = Number(process.env.SOUND_ENGINE_BROWSER_CPU_THROTTLE ?? '1');
const profileDir = `/tmp/chrome-sound-smoke-${process.pid}`;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.min.js': 'text/javascript' };
const page = `<!doctype html><meta charset="utf-8"><title>Sound smoke</title><pre id="out">pending</pre>`;
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname === '/smoke.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end(page); return; }
    const path = normalize(join(root, decodeURIComponent(url.pathname)));
    if (!path.startsWith(root)) { res.writeHead(403); res.end(); return; }
    const body = await readFile(path);
    res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const chrome = spawn(chromiumBin, [
  '--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu',
  '--autoplay-policy=no-user-gesture-required', '--remote-debugging-port=9223',
  `--user-data-dir=${profileDir}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });
let stderr = '';
chrome.stderr.on('data', (chunk) => { stderr += chunk; });
for (let i = 0; i < 100; i += 1) {
  try { const r = await fetch('http://127.0.0.1:9223/json/version'); if (r.ok) break; } catch {}
  await new Promise((r) => setTimeout(r, 100));
}
const target = await (await fetch(`http://127.0.0.1:9223/json/new?http://127.0.0.1:${port}/smoke.html`, { method: 'PUT' })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
let id = 0; const pending = new Map();
ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.id !== undefined && pending.has(message.id)) { pending.get(message.id)(message); pending.delete(message.id); }
};
const send = (method, params = {}) => new Promise((resolve) => { const current = ++id; pending.set(current, resolve); ws.send(JSON.stringify({ id: current, method, params })); });
await send('Runtime.enable');
if (Number.isFinite(cpuThrottle) && cpuThrottle > 1) await send('Emulation.setCPUThrottlingRate', { rate: cpuThrottle });
await new Promise((r) => setTimeout(r, 1000));
const expression = String.raw`(async () => {
  const out = { startedAt: new Date().toISOString(), userAgent: navigator.userAgent, hardwareConcurrency: navigator.hardwareConcurrency, cpuThrottle: ${cpuThrottle} };
  try {
    const mod = await import('/sound-engine.js');
    const context = new AudioContext({ latencyHint: 'interactive' });
    out.contextStateBeforeResume = context.state;
    await context.resume();
    out.contextState = context.state;
    out.sampleRate = context.sampleRate;
    out.baseLatencySeconds = context.baseLatency ?? null;
    out.outputLatencySeconds = context.outputLatency ?? null;
    const analyser = context.createAnalyser();
    analyser.fftSize = 2048;
    const silent = context.createGain();
    silent.gain.value = 0;
    analyser.connect(silent);
    silent.connect(context.destination);
    const originalConnect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function(destination, ...rest) {
      const result = originalConnect.call(this, destination, ...rest);
      if (destination === context.destination && this !== silent && this !== analyser) {
        try { originalConnect.call(this, analyser); } catch {}
      }
      return result;
    };
    let soundFontBytes = null;
    const repositoryLoader = new mod.RepoSoundFontLoader();
    const loader = { load: async (modelId, signal) => { const bytes = await repositoryLoader.load(modelId, signal); soundFontBytes = bytes.slice(0); return bytes; } };
    const backend = new mod.SpessaSynthBrowserBackend(context, { workletUrl: new URL('/spessasynth_processor.min.js', location.href) });
    let endedMs = null;
    const engine = new mod.SoundEngine(loader, backend, { onEnded: () => { endedMs = performance.now() - playStart; } });
    const controller = new AbortController();
    const cancelStart = performance.now();
    const cancelled = engine.load('${model}', { signal: controller.signal }).then(() => 'resolved', (error) => error.name);
    setTimeout(() => controller.abort(), 25);
    out.cancelResult = await cancelled;
    out.cancelMs = performance.now() - cancelStart;
    out.cancelStatus = engine.status;
    const loadStart = performance.now();
    await engine.load('${model}');
    const ascii = (view, offset, length) => String.fromCharCode(...new Uint8Array(view.buffer, offset, length));
    const decodedPcmBytes = (buffer) => {
      const view = new DataView(buffer);
      if (ascii(view, 0, 4) !== 'RIFF') return null;
      let offset = 12;
      let total = 0;
      while (offset + 8 <= view.byteLength) {
        const id = ascii(view, offset, 4);
        const size = view.getUint32(offset + 4, true);
        if (id === 'LIST' && ascii(view, offset + 8, 4) === 'pdta') {
          let sub = offset + 12;
          const end = offset + 8 + size;
          while (sub + 8 <= end) {
            const subId = ascii(view, sub, 4);
            const subSize = view.getUint32(sub + 4, true);
            if (subId === 'shdr') {
              for (let record = sub + 8; record + 46 <= sub + 8 + subSize; record += 46) {
                const name = ascii(view, record, 20).replace(/\0/g, '').trim();
                if (name.length === 0) continue;
                const start = view.getUint32(record + 20, true);
                const finish = view.getUint32(record + 24, true);
                if (finish > start) total += (finish - start) * 2;
              }
            }
            sub += 8 + subSize + (subSize & 1);
          }
        }
        offset += 8 + size + (size & 1);
      }
      return total;
    };
    out.soundFontBytes = soundFontBytes?.byteLength ?? null;
    out.decodedPcmBytes = soundFontBytes === null ? null : decodedPcmBytes(soundFontBytes);
    out.decodedPcmRatio = out.soundFontBytes && out.decodedPcmBytes ? out.decodedPcmBytes / out.soundFontBytes : null;
    out.loadMs = performance.now() - loadStart;
    out.loaded = backend.loaded;
    const presets = backend.listPresets();
    out.presetCount = presets.length;
    out.drumPresetCount = presets.filter((preset) => preset.isDrum).length;
    out.bankCount = new Set(presets.map((preset) => preset.bankMSB + ':' + preset.bankLSB)).size;
    out.presetSample = presets.filter((preset) => !preset.isDrum).slice(0, 3).map(({ name, program, bankMSB, bankLSB }) => ({ name, program, bankMSB, bankLSB }));
    out.enginePresetCount = engine.presets.length;
    const score = {
      schemaVersion: 1, id: 'smoke', title: 'Sound smoke',
      instruments: [{ id: 'i1', name: 'Acoustic Grand Piano', midiProgram: 0 }],
      parts: [{ id: 'p1', name: 'Piano', instrumentId: 'i1', staves: [{ id: 's1', number: 1, measures: [{
        id: 'm1', number: '1', length: { numerator: 4, denominator: 4 },
        attributes: { time: { beats: 4, beatUnit: 4 }, key: { fifths: 0 }, clef: { sign: 'G', line: 2 } },
        voices: [{ id: 'v1', number: 1, events: [{ kind: 'note', id: 'n1', position: { numerator: 0, denominator: 1 }, duration: { numerator: 1, denominator: 1 }, writtenDuration: { base: 1 }, pitch: { step: 'C', alter: 0, octave: 4 }, soundingPitch: { step: 'C', alter: 0, octave: 4 } }] }],
      }] }] }],
    };
    const data = new Float32Array(analyser.fftSize);
    const peak = () => {
      analyser.getFloatTimeDomainData(data);
      let maximum = 0;
      for (const sample of data) maximum = Math.max(maximum, Math.abs(sample));
      return maximum;
    };
    const playStart = performance.now();
    engine.play(score);
    out.playStatus = engine.status;
    let firstSoundMs = null;
    while (performance.now() - playStart < 3000) {
      if (peak() > 0.001) { firstSoundMs = performance.now() - playStart; break; }
      await new Promise((r) => setTimeout(r, 10));
    }
    out.firstSoundMs = firstSoundMs;
    out.statusAfterPlay = engine.status;
    while (endedMs === null && performance.now() - playStart < 6000) {
      void engine.status;
      await new Promise((r) => setTimeout(r, 10));
    }
    out.endStatusMs = endedMs;
    out.statusAfterEnd = engine.status;
    const steps = [['C', 0], ['C', 1], ['D', 0], ['D', 1], ['E', 0], ['F', 0], ['F', 1], ['G', 0], ['G', 1], ['A', 0], ['A', 1], ['B', 0]];
    const pitchFor = (midi) => {
      const [step, alter] = steps[midi % 12];
      return { step, alter, octave: Math.floor(midi / 12) - 1 };
    };
    const polyPitches = Array.from({ length: 48 }, (_, index) => pitchFor(36 + index));
    const polyScore = {
      schemaVersion: 1, id: 'poly', title: 'Polyphony',
      instruments: [{ id: 'i1', name: 'Acoustic Grand Piano', midiProgram: 0 }],
      parts: [{ id: 'p1', name: 'Piano', instrumentId: 'i1', staves: [{ id: 's1', number: 1, measures: [{
        id: 'm1', number: '1', length: { numerator: 4, denominator: 4 },
        attributes: { time: { beats: 4, beatUnit: 4 }, key: { fifths: 0 }, clef: { sign: 'G', line: 2 } },
        voices: [{ id: 'v1', number: 1, events: [{ kind: 'chord', id: 'c1', position: { numerator: 0, denominator: 1 }, duration: { numerator: 1, denominator: 1 }, writtenDuration: { base: 1 }, tones: polyPitches.map((pitch, index) => ({ id: 't' + index, pitch, soundingPitch: pitch })) }] }],
      }] }] }],
    };
    engine.play(polyScore);
    await new Promise((resolve) => setTimeout(resolve, 400));
    out.polyphonyRequested = polyPitches.length;
    out.polyphonyPeak = peak();
    await new Promise((resolve) => setTimeout(resolve, 700));
    out.sustainedPeak = peak();
    await new Promise((resolve) => setTimeout(resolve, 650));
    out.sustainedPeakNearEnd = peak();
    const lifeScore = structuredClone(polyScore);
    lifeScore.parts[0].staves[0].measures[0].attributes.tempo = { beatsPerMinute: 60, beatUnit: 4 };
    engine.play(lifeScore);
    await new Promise((resolve) => setTimeout(resolve, 400));
    out.lifecyclePlayingStatus = engine.status;
    out.lifecyclePeakBeforePause = peak();
    out.lifecyclePositionBeforePause = engine.positionSeconds;
    engine.pause();
    const pausedPosition = engine.positionSeconds;
    await new Promise((resolve) => setTimeout(resolve, 400));
    out.lifecyclePausedStatus = engine.status;
    out.lifecyclePausedPeak = peak();
    out.lifecyclePausedPosition = pausedPosition;
    out.lifecyclePausedPositionAfterWait = engine.positionSeconds;
    engine.resume();
    await new Promise((resolve) => setTimeout(resolve, 300));
    out.lifecycleResumedStatus = engine.status;
    out.lifecycleResumedPeak = peak();
    out.lifecyclePositionAfterResume = engine.positionSeconds;
    engine.pause();
    engine.seek(1.5);
    out.lifecycleSeekWhilePaused = engine.positionSeconds;
    engine.resume();
    await new Promise((resolve) => setTimeout(resolve, 150));
    out.lifecycleSeekResumedStatus = engine.status;
    out.lifecycleSeekResumedPosition = engine.positionSeconds;
    engine.seek(999);
    out.lifecycleSeekClamped = engine.positionSeconds;
    let invalidSeek = null;
    try { engine.seek(-1); } catch (error) { invalidSeek = error.message; }
    out.lifecycleInvalidSeek = invalidSeek;
    engine.stop();
    out.lifecycleStoppedStatus = engine.status;
    out.lifecycleStoppedPosition = engine.positionSeconds;
    engine.unload();
    await context.close();
    out.ok = true;
  } catch (error) {
    out.ok = false;
    out.error = error instanceof Error ? (error.stack || error.message) : String(error);
  }
  return out;
})()`;
const response = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
console.log(JSON.stringify(response.result?.result?.value ?? response, null, 2));
ws.close(); chrome.kill('SIGTERM'); server.close();
try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
setTimeout(() => process.exit(0), 500);
