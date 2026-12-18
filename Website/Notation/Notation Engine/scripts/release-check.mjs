import { spawnSync } from "node:child_process";
import { accessSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const run = (command, args, cwd = root) => {
  const result = spawnSync(command, args, { cwd, stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
};

for (const relative of ["../../Notation Doc/API.md", "../../Notation Doc/DOC.md", "../../Notation Doc/FORMAT_SUPPORT.md", "../../Notation Doc/RELEASE.md", "../../Notation Doc/ACCURACY_BENCHMARK.md", "../../Notation Doc/ENGRAVING_GEOMETRY.md", "../../Notation Plan/NOTATION_ENGINE_PLAN.md", "../schema/notation.schema.json"]) {
  accessSync(fileURLToPath(new URL(relative, import.meta.url)));
}

// Notation-only checks are mandatory. build:browser is deliberately excluded:
// it writes a host-owned asset outside this package.
run("npm", ["run", "typecheck"]);
run("npm", ["run", "build"]);
run("npm", ["run", "api:surface"]);
run("npm", ["test"]);

const optionalContracts = [
  {
    name: "Sound contract",
    test: "../../../Sound/Sound Engine/test/phase3.test.mjs",
    reason: "Sound Engine test file is not present",
  },
  {
    name: "Writer contract",
    test: "../../../Writer/Writer Engine/test/notation-workspace.test.mjs",
    reason: "Writer Engine test file is not present",
  },
  {
    name: "Video contract",
    test: "../../../Video/Video Engine/Video Engine/test/notation-video-adapter.test.mjs",
    reason: "Video Engine test file is not present",
  },
];

const hostChecks = process.env.NOTATION_RELEASE_HOST_CHECKS === "1";
let optionalFailures = 0;
for (const contract of optionalContracts) {
  if (!hostChecks) {
    console.log(`release check: skipped ${contract.name}: host contract checks are opt-in (set NOTATION_RELEASE_HOST_CHECKS=1)`);
    continue;
  }
  const path = fileURLToPath(new URL(contract.test, import.meta.url));
  try {
    accessSync(path);
  } catch {
    console.log(`release check: skipped ${contract.name}: ${contract.reason}`);
    continue;
  }
  const result = spawnSync(process.execPath, ["--test", path], { cwd: root, stdio: "inherit" });
  if (result.status === 0) console.log(`release check: ${contract.name} passed`);
  else {
    optionalFailures += 1;
    console.error(`release check: ${contract.name} failed (optional; Notation checks already passed)`);
  }
}

if (optionalFailures > 0) console.error(`release check: ${optionalFailures} optional host contract(s) failed`);
console.log("release check: Notation verification passed");
