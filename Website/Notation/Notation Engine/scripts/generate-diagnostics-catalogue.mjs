import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, files);
    else if (path.endsWith(".ts")) files.push(path);
  }
  return files;
}

const codes = new Map();
const add = (code, severity, file) => {
  if (!codes.has(code)) codes.set(code, { severities: new Set(), files: new Set(), sites: 0 });
  const entry = codes.get(code);
  entry.severities.add(severity);
  entry.files.add(file);
  entry.sites += 1;
};

for (const path of walk("src")) {
  const source = readFileSync(path, "utf8");
  const file = relative(".", path);
  for (const match of source.matchAll(/code:\s*"([A-Z0-9_]+)"/g)) {
    const window = source.slice(match.index, match.index + 240);
    add(match[1], /severity:\s*"(error|warning|info)"/.exec(window)?.[1] ?? "error", file);
  }
  for (const match of source.matchAll(/\.add\("([A-Z0-9_]+)"/g)) add(match[1], "error", file);
}

const rows = [...codes.entries()].sort(([left], [right]) => left.localeCompare(right)).map(([code, entry]) => {
  const severities = [...entry.severities].sort().join(", ");
  const files = [...entry.files].sort().map((file) => `\`${file}\``).join("<br>");
  return `| \`${code}\` | ${severities} | ${files} | ${entry.sites} |`;
});
const text = `# Diagnostic catalogue

Generated from the engine source by \`npm run diagnostics:update\`. The
diagnostics audit fails when a code, severity or site count drifts.

| Code | Severity | Emitting source | Sites |
| --- | --- | --- | ---: |
${rows.join("\n")}
`;
writeFileSync(new URL("../../Notation Doc/DIAGNOSTICS.md", import.meta.url), text);
console.log(`wrote ${rows.length} diagnostic codes`);
