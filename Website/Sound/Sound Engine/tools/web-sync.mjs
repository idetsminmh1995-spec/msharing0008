import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = resolve(packageRoot, "../../..");
const outputDir = resolve(repoRoot, "Website/Web/Web");
const entryPoint = resolve(packageRoot, "dist/index.js");
const processorSource = resolve(packageRoot, "node_modules/spessasynth_lib/dist/spessasynth_processor.min.js");
const outputBundle = resolve(outputDir, "sound-engine.js");
const outputProcessor = resolve(outputDir, "spessasynth_processor.min.js");
const outputManifest = resolve(outputDir, "sound-engine-manifest.json");

await readFile(entryPoint);
await readFile(processorSource);
await mkdir(outputDir, { recursive: true });

const result = await build({
  entryPoints: [entryPoint],
  outfile: outputBundle,
  bundle: true,
  format: "esm",
  platform: "browser",
  target: ["es2020"],
  packages: "bundle",
  metafile: true,
  logLevel: "info",
});
await copyFile(processorSource, outputProcessor);

const bundledImports = Object.values(result.metafile.outputs)
  .flatMap((output) => output.imports)
  .map((entry) => entry.path);
if (bundledImports.length > 0) {
  throw new Error(`Browser bundle retained imports: ${bundledImports.join(", ")}`);
}

const processorBytes = await readFile(outputProcessor);
const processorSha256 = createHash("sha256").update(processorBytes).digest("hex");
const manifest = {
  entry: "sound-engine.js",
  worklet: "spessasynth_processor.min.js",
  workletSha256: processorSha256,
};
await writeFile(outputManifest, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Synchronized browser Sound Engine to ${outputDir}`);
