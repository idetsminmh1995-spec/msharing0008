import { performance } from "node:perf_hooks";
import { SoundBankLoader } from "spessasynth_core";
import { RepoSoundFontLoader, SOUND_FONT_MODELS } from "../dist/index.js";

if (process.env.SOUND_ENGINE_REPO_SMOKE !== "1") {
  console.log("Repository SoundFont smoke skipped. Set SOUND_ENGINE_REPO_SMOKE=1 to download and parse the verified repository bank.");
  process.exit(0);
}

const loader = new RepoSoundFontLoader();
for (const model of Object.keys(SOUND_FONT_MODELS)) {
  const start = performance.now();
  const bytes = await loader.load(model);
  const loaded = SoundBankLoader.fromArrayBuffer(bytes, { sampleData: false });
  console.log(JSON.stringify({ model, bytes: bytes.byteLength, presets: loaded.presets.length, loadMs: Number((performance.now() - start).toFixed(1)) }));
}
