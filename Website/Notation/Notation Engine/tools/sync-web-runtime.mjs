import { copyFile, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const packageRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const distEntry = resolve(packageRoot, "dist/index.js");
const canonicalBundle = resolve(packageRoot, "dist/notation-engine.js");
const webRuntimeDirectory = resolve(packageRoot, "../../Web/Web");
const webRuntimeBundle = resolve(webRuntimeDirectory, "notation-engine.js");
const legacyWebRuntimeDirectory = resolve(webRuntimeDirectory, "notation-engine");

await rm(legacyWebRuntimeDirectory, { recursive: true, force: true });
await rm(webRuntimeBundle, { force: true });
await rm(canonicalBundle, { force: true });
await build({
  bundle: true,
  entryPoints: [distEntry],
  format: "esm",
  outfile: canonicalBundle,
  platform: "browser",
  target: "es2020",
  minify: true,
  charset: "utf8",
  legalComments: "none",
  sourcemap: false,
});

await copyFile(canonicalBundle, webRuntimeBundle);
console.log("Built the canonical browser bundle at Website/Notation/Notation Engine/dist/notation-engine.js and published it to Website/Web/Web/notation-engine.js.");
