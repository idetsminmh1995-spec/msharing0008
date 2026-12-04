import { rm } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const packageRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const distEntry = resolve(packageRoot, "dist/index.js");
const webRuntimeDirectory = resolve(packageRoot, "../../Web/Web");
const webRuntimeBundle = resolve(webRuntimeDirectory, "notation-engine.js");
const legacyWebRuntimeDirectory = resolve(webRuntimeDirectory, "notation-engine");

await rm(legacyWebRuntimeDirectory, { recursive: true, force: true });
await rm(webRuntimeBundle, { force: true });
await build({
  bundle: true,
  entryPoints: [distEntry],
  format: "esm",
  outfile: webRuntimeBundle,
  platform: "browser",
  target: "es2020",
  legalComments: "none",
  sourcemap: false,
});

console.log("Built the single Web Notation Engine runtime at Website/Web/Web/notation-engine.js.");
