import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { clefEvidenceRows } from "../scripts/clef-evidence-report.mjs";

const doc = readFileSync(fileURLToPath(new URL("../../Notation Doc/ORACLE_FINDINGS.md", import.meta.url)), "utf8");
const rows = clefEvidenceRows();

test("every corpus staff without an opening clef is in the evidence table", () => {
  assert.ok(rows.length > 0);
  for (const row of rows) {
    const line = `| \`${row.name}\` | ${row.staff} | ${row.declared} | ${row.firstClef} | ${row.range} | ${row.chosen} | ${row.maxLedger} |`;
    assert.ok(doc.includes(line), `${row.name} staff ${row.staff} is missing from ORACLE_FINDINGS.md`);
  }
});

test("every inferred opening clef keeps the opening notes within four ledger lines", () => {
  for (const row of rows) assert.ok(row.maxLedger <= 4, `${row.name} staff ${row.staff} needs ${row.maxLedger} ledger lines`);
});
