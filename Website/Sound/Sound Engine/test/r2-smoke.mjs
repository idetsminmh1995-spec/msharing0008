import { performance } from "node:perf_hooks";
import { SoundBankLoader } from "spessasynth_core";
import { R2SoundFontLoader, SOUND_FONT_MODELS } from "../dist/index.js";

if (process.env.SOUND_ENGINE_R2_SMOKE !== "1") {
  console.log("R2 smoke skipped. Set SOUND_ENGINE_R2_SMOKE=1 to download and parse all three public banks.");
  process.exit(0);
}

const loader = new R2SoundFontLoader();
for (const model of Object.keys(SOUND_FONT_MODELS)) {
  const start = performance.now();
  const bytes = await loader.load(model);
  const loaded = SoundBankLoader.fromArrayBuffer(bytes, { sampleData: false });
  console.log(JSON.stringify({ model, bytes: bytes.byteLength, presets: loaded.presets.length, loadMs: Number((performance.now() - start).toFixed(1)) }));
}
