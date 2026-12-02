import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import process from "node:process";

const root = fileURLToPath(new URL("..", import.meta.url));
const roots = ["src", "test", "tools"];
const extensions = new Set([".ts", ".mjs"]);
const failures = [];

for (const relativeRoot of roots) await visit(path.join(root, relativeRoot));
if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else console.log("Format check passed: UTF-8, LF, final newline, no tabs or trailing whitespace.");

async function visit(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) await visit(absolute);
    else if (extensions.has(path.extname(entry.name))) await checkFile(absolute);
  }
}

async function checkFile(absolute) {
  const text = await readFile(absolute, "utf8");
  const label = path.relative(root, absolute);
  if (text.includes("\r")) failures.push(`${label}: expected LF line endings`);
  if (!text.endsWith("\n")) failures.push(`${label}: expected final newline`);
  for (const [index, line] of text.split("\n").entries()) {
    if (line.includes("\t")) failures.push(`${label}:${index + 1}: tabs are not allowed`);
    if (/[\t ]+$/.test(line)) failures.push(`${label}:${index + 1}: trailing whitespace`);
  }
}
