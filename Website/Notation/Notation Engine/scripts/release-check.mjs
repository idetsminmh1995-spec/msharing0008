import { spawnSync } from "node:child_process";
import { accessSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const prerequisites = [
  ["../../../Sound/Sound Engine/node_modules", "Sound dependencies are missing; run npm ci in Website/Sound/Sound Engine"],
];
for (const [relative, message] of prerequisites) {
  try {
    accessSync(fileURLToPath(new URL(relative, import.meta.url)));
  } catch {
    console.error(`release check: ${message}`);
    process.exit(1);
  }
}
const run = (command, args, cwd = root) => {
  const result = spawnSync(command, args, { cwd, stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
};

for (const relative of ["../../Notation Doc/API.md", "../../Notation Doc/DOC.md", "../../Notation Doc/FORMAT_SUPPORT.md", "../../Notation Doc/RELEASE.md", "../../Notation Plan/NOTATION_ENGINE_PLAN.md"]) {
  accessSync(fileURLToPath(new URL(relative, import.meta.url)));
}
run("npm", ["run", "verify"]);
run(process.execPath, ["--test", fileURLToPath(new URL("../../../Writer/Writer Engine/test/notation-workspace.test.mjs", import.meta.url))]);
run(process.execPath, ["--test", fileURLToPath(new URL("../../../Video/Video Engine/Video Engine/test/notation-video-adapter.test.mjs", import.meta.url))]);
console.log("release check: engine, Writer, and Video verification passed");
