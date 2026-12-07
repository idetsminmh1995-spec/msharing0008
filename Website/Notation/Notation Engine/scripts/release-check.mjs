import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const failures = [];
const packageJson = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

function fail(message) {
  failures.push(message);
}

if (JSON.stringify(Object.keys(packageJson.exports ?? {})) !== JSON.stringify(["."])) fail("exports must expose only the root entry point");
if (!Array.isArray(packageJson.files) || !packageJson.files.includes("dist")) fail("package files must include dist");
for (const file of ["dist/index.js", "dist/index.d.ts", "dist/browser/notation-engine.js"]) {
  if (!existsSync(join(root, file))) fail(`missing release artifact ${file}`);
}

let pack;
try {
  const parsed = JSON.parse(execFileSync("npm", ["pack", "--dry-run", "--json"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
  pack = Array.isArray(parsed) ? parsed[0] : Object.values(parsed)[0];
} catch (error) {
  fail(`npm pack --dry-run failed: ${error instanceof Error ? error.message : String(error)}`);
}
if (pack !== undefined) {
  const files = new Set((pack?.files ?? []).map((entry) => entry.path));
  for (const required of ["dist/index.js", "dist/index.d.ts", "dist/browser/notation-engine.js"]) {
    if (!files.has(required)) fail(`npm pack does not include ${required}`);
  }
  for (const forbidden of ["src/", "test/", "third_party/", "scripts/"]) {
    if ([...files].some((file) => file.startsWith(forbidden))) fail(`npm pack includes ${forbidden}`);
  }
}

const engine = await import(pathToFileURL(join(root, "dist/index.js")).href);
if (engine.PUBLIC_API_VERSION !== packageJson.version) fail(`PUBLIC_API_VERSION ${engine.PUBLIC_API_VERSION} does not match package version ${packageJson.version}`);
if (packageJson.dependencies === undefined || Object.keys(packageJson.dependencies).sort().join(",") !== "fflate") fail("runtime dependencies changed; record and review them first");

function filesIn(directory) {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return existsSync(path) && path.endsWith(".js") ? [path] : [];
  });
}
for (const file of filesIn(join(root, "dist"))) {
  const text = readFileSync(file, "utf8").replace(/https?:\/\/www\.w3\.org\/[^"'\s)]*/g, "");
  if (/https?:\/\//.test(text)) fail(`${relative(root, file)} contains a remote reference`);
}

if (failures.length > 0) {
  process.stderr.write(`Release check failed:\n${failures.map((entry) => `- ${entry}`).join("\n")}\n`);
  process.exit(1);
}
process.stdout.write(`Release check passed: package ${packageJson.version}, root export, dist artifacts, and pack contents.\n`);
