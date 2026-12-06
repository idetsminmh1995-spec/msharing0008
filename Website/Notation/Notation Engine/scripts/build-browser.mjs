import { build } from "esbuild";

await build({
  entryPoints: ["src/index.ts"],
  bundle: true,
  format: "iife",
  globalName: "MSharingNotationEngine",
  platform: "browser",
  target: ["es2022"],
  outfile: "dist/browser/notation-engine.js",
  sourcemap: false,
  logLevel: "silent",
});
