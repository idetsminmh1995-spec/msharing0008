import { access, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const dist = path.join(root, "dist");
const src = path.join(root, "src");
const artifactExtensions = new Set([".js", ".d.ts"]);
const sourceFor = (relative) => {
  const withoutDeclaration = relative.endsWith(".d.ts") ? relative.slice(0, -5) : relative.slice(0, -3);
  return path.join(src, `${withoutDeclaration}.ts`);
};

async function filesIn(directory, prefix = "") {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const relative = path.join(prefix, entry.name);
    if (entry.isDirectory()) files.push(...await filesIn(path.join(directory, entry.name), relative));
    else files.push(relative);
  }
  return files;
}

try {
  await access(dist);
} catch {
  throw new Error("dist/ is missing; run npm run build before npm run check:dist");
}

const artifacts = (await filesIn(dist)).filter((file) => artifactExtensions.has(path.extname(file)) || file.endsWith(".d.ts"));
const orphaned = [];
for (const artifact of artifacts) {
  const source = sourceFor(artifact);
  try {
    await access(source);
  } catch {
    orphaned.push(`${artifact} -> ${path.relative(root, source)}`);
  }
}
if (orphaned.length > 0) {
  throw new Error(`dist contains artifacts without matching src files:\n${orphaned.join("\n")}`);
}
console.log(`Checked ${artifacts.length} dist JavaScript/declaration artifacts against src/`);
