import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const directories = ["src", "test", "scripts"];
const codeExtensions = new Set([".ts", ".mjs"]);
const textExtensions = new Set([".ts", ".mjs", ".json"]);
const failures = [];

function filesIn(directory) {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? filesIn(path) : [path];
  });
}

for (const directory of directories) {
  for (const file of filesIn(join(root, directory))) {
    const extension = file.slice(file.lastIndexOf("."));
    if (!textExtensions.has(extension)) continue;
    const text = readFileSync(file, "utf8");
    const path = relative(root, file);
    if (text.includes("\r")) failures.push(`${path}: CRLF line ending`);
    if (text.length > 0 && !text.endsWith("\n")) failures.push(`${path}: missing final newline`);
    const lines = text.split("\n");
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];
      if (/[ \t]+$/.test(line)) failures.push(`${path}:${index + 1}: trailing whitespace`);
      if (codeExtensions.has(extension) && line.includes("\t")) failures.push(`${path}:${index + 1}: tab character`);
    }
    if (directory === "src") {
      if (/\bconsole\.(log|error|warn)\(/.test(text)) failures.push(`${path}: console output in src`);
      if (/\b(TODO|FIXME)\b/.test(text)) failures.push(`${path}: unfinished TODO/FIXME marker`);
    }
  }
}

if (failures.length > 0) {
  process.stderr.write(`Style check failed:\n${failures.map((entry) => `- ${entry}`).join("\n")}\n`);
  process.exit(1);
}
process.stdout.write("Style check passed: LF, UTF-8, final newline, no trailing whitespace, no tabs, no console output in src.\n");
