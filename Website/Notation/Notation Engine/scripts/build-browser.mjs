import { build } from "esbuild";
import { copyFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = fileURLToPath(new URL("../dist/browser/notation-engine.js", import.meta.url));
await mkdir(fileURLToPath(new URL("../dist/browser/", import.meta.url)), { recursive: true });
await build({
  entryPoints: [fileURLToPath(new URL("../src/index.ts", import.meta.url))],
  bundle: true,
  format: "iife",
  globalName: "MSharingNotationEngine",
  platform: "browser",
  target: ["es2020"],
  outfile: out,
  sourcemap: false,
  logLevel: "silent",
});
await copyFile(out, fileURLToPath(new URL("../../../Web/Web/notation-engine-public.js", import.meta.url)));
await copyFile(
  fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url)),
  fileURLToPath(new URL("../../../Web/Web/Bravura.otf", import.meta.url)),
);
console.log(`Browser bundle: ${out}`);
console.log("Published notation-engine-public.js and Bravura.otf");
