import { copyFile, mkdir, readdir, rm } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const distRoot = join(packageRoot, "dist");
const webRuntimeRoot = resolve(packageRoot, "../../Web/Web/notation-engine");

async function collectJavaScript(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const sourcePath = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await collectJavaScript(sourcePath));
    else if (entry.isFile() && entry.name.endsWith(".js")) files.push(sourcePath);
  }
  return files;
}

const sourceFiles = await collectJavaScript(distRoot);
if (!sourceFiles.some((path) => path === join(distRoot, "index.js"))) {
  throw new Error("Build the Notation Engine before syncing its Web runtime (missing dist/index.js)");
}

await rm(webRuntimeRoot, { recursive: true, force: true });
await mkdir(webRuntimeRoot, { recursive: true });
for (const sourcePath of sourceFiles) {
  const destinationPath = join(webRuntimeRoot, relative(distRoot, sourcePath));
  await mkdir(dirname(destinationPath), { recursive: true });
  await copyFile(sourcePath, destinationPath);
}

console.log(`Synced ${sourceFiles.length} Notation Engine ESM modules to Website/Web/Web/notation-engine/.`);
