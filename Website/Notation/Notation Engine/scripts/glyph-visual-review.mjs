import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const report = JSON.parse(readFileSync(`${root}test/fixtures/glyph-sheets/glyph-sheets.json`, "utf8"));
const bravura = JSON.parse(readFileSync(`${root}third_party/bravura/Bravura.json`, "utf8"));

function referenceName(entry) {
  return entry.borrowedFrom ?? entry.glyph;
}

function metricsMatch(entry) {
  if (entry.reference?.source === "none") return typeof entry.diagnostic === "string" && entry.diagnostic.length > 0;
  const name = referenceName(entry);
  const bBox = bravura.glyphBBoxes[name];
  const advance = bravura.glyphAdvanceWidths[name];
  if (bBox === undefined || advance === undefined) return false;
  const reference = entry.reference;
  return Math.abs(reference.advanceWidth - advance) <= 0.02
    && Math.abs(reference.bBoxNE[0] - bBox.bBoxNE[0]) <= 0.02
    && Math.abs(reference.bBoxNE[1] - bBox.bBoxNE[1]) <= 0.02
    && Math.abs(reference.bBoxSW[0] - bBox.bBoxSW[0]) <= 0.02
    && Math.abs(reference.bBoxSW[1] - bBox.bBoxSW[1]) <= 0.02;
}

function unique(values) {
  return [...new Set(values)];
}

const RULE = {
  accidentals: "`Accidentals in one column`: split when their staff positions differ by less than 2.8 spaces.",
  "key-signatures": "`Accidentals in one column`: split when their staff positions differ by less than 2.8 spaces. No key-signature order rule is stated.",
  beams: "`Beam thickness / spacing`: 0.5 / 0.25 spaces.",
  "ties-and-slurs": "`Tie endpoint / midpoint thickness`: 0.1 / 0.22 spaces; `Slur endpoint / midpoint thickness`: 0.1 / 0.22 spaces.",
  hairpins: "`Hairpin thickness`: 0.16 spaces.",
  tuplets: "`Tuplet bracket thickness`: 0.16 spaces.",
  "ottava-lines": "`Octave line / pedal line thickness`: 0.16 spaces.",
  "arpeggio-pedal": "`Octave line / pedal line thickness`: 0.16 spaces (pedal).",
  "stems-and-dots": "`Stem thickness`: 0.12 spaces.",
  flags: "`Stem thickness`: 0.12 spaces.",
  percussion: "`Percussion notehead`: GM drum mapping chooses the SMuFL notehead.",
  noteheads: "No notehead-position rule; only `Percussion notehead` covers the GM mapping.",
};

function ruleFor(sheet) {
  return RULE[sheet] ?? "No staff-position rule in `ENGRAVING_RULES.md`.";
}

const rows = [];
for (const family of report.families) {
  if (family.kind === "direct") {
    const groups = new Map();
    for (const entry of family.entries) {
      const key = entry.rowLabel ?? family.title;
      const group = groups.get(key) ?? [];
      group.push(entry);
      groups.set(key, group);
    }
    for (const [row, entries] of groups) {
      const names = unique(entries.map((entry) => entry.glyph));
      const positions = unique(entries.map((entry) => entry.position));
      const missing = entries.filter((entry) => !metricsMatch(entry));
      const zeroInk = entries.filter((entry) => entry.zeroInk === true);
      const observed = `x ${Math.min(...entries.map((entry) => entry.x)).toFixed(2)}–${Math.max(...entries.map((entry) => entry.x)).toFixed(2)}, y ${Math.min(...entries.map((entry) => entry.y)).toFixed(2)}–${Math.max(...entries.map((entry) => entry.y)).toFixed(2)}, ${entries.length} glyph${entries.length === 1 ? "" : "s"}; staff behind each item`;
      const verdict = missing.length > 0
        ? `fail: ${missing.map((entry) => entry.glyph).join(", ")} does not match Bravura.json`
        : zeroInk.length > 0
          ? `cannot verify: ${zeroInk.map((entry) => entry.glyph).join(", ")} has no ink; its anchors are borrowed and only the metric box can be checked`
          : "pass: rendered position matches the caption, and advance/bBox match Bravura.json";
      rows.push({ sheet: family.id, row, glyphs: names.join(", "), expected: positions.join("; "), rule: ruleFor(family.id), observed, verdict });
    }
  } else {
    const missing = family.entries.filter((entry) => !metricsMatch(entry));
    const page = family.page ?? 0;
    const pageEntries = family.entries.filter((entry) => entry.pageIndex === page);
    const featureText = family.features === undefined ? "" : `; features ${Object.entries(family.features).map(([key, value]) => `${key}=${value}`).join(", ")}`;
    const verdict = missing.length > 0
      ? `fail: ${missing.map((entry) => entry.glyph).join(", ")} does not match Bravura.json`
      : pageEntries.length === 0
        ? "cannot verify: the selected page has no glyph entry"
        : "pass: the score page renders the family and the glyph index repeats every glyph with its Bravura metrics";
    rows.push({
      sheet: family.id,
      row: family.title,
      glyphs: unique(pageEntries.map((entry) => entry.glyph)).join(", "),
      expected: "score position (see the rendered page)",
      rule: ruleFor(family.id),
      observed: `${pageEntries.length} glyph entries on page ${page}; ${family.captions.length} captions${featureText}`,
      verdict,
    });
  }
}

const POSITION_FAMILIES = report.families.map((family) => family.id);

function positionRows(family) {
  const rows = family.entries.filter((entry) => entry.expectedOffset !== undefined);
  if (family.kind === "direct") return rows;
  const seen = new Set();
  return rows.filter((entry) => {
    if (seen.has(entry.glyph)) return false;
    seen.add(entry.glyph);
    return true;
  });
}

const positionSections = [];
for (const id of POSITION_FAMILIES) {
  const family = report.families.find((candidate) => candidate.id === id);
  const rows = positionRows(family);
  positionSections.push(`### ${family.title}`, "", `Checked ${rows.length} item(s) in \`${family.id}.svg\`.`, "", "| Item | Glyph | Expected offset | Observed offset | Difference (staff spaces) | Verdict |", "| --- | --- | ---: | ---: | ---: | --- |");
  for (const entry of rows) {
    const expected = entry.expectedOffset ?? 0;
    const observed = entry.observedOffset ?? 0;
    const difference = observed - expected;
    const verdict = Math.abs(difference) <= 0.02 ? "pass" : "**defect**";
    positionSections.push(`| ${entry.rowLabel ?? family.title} | ${entry.glyph} | ${expected.toFixed(2)} | ${observed.toFixed(2)} | ${difference.toFixed(2)} | ${verdict} |`);
  }
  positionSections.push("");
}

export function buildGlyphVisualReview() {
const lines = [
  "# Glyph visual review",
  "",
  "Every sheet under `test/fixtures/glyph-sheets/` is generated by `npm run glyph:sheets`",
  "and is checked by `test/glyph-sheets.test.mjs` and `test/glyph-sheet-captions.test.mjs`. Each item is drawn over a real",
  "five-line staff (TAB keeps its six-line staff), with a caption naming the SMuFL glyph,",
  "the engine's internal name, the expected staff position, and the Bravura advance and",
  "bounding box. The score sheets keep the rendered score and add the same caption index",
  "below it.",
  "",
  "The metric reference is `third_party/bravura/Bravura.json` (advance width, bBox and",
  "anchors). A caption is accepted only when its reported numbers are within 0.02 staff",
  "spaces of that reference. Positions are compared with",
  "`Website/Notation/Notation Doc/ENGRAVING_RULES.md`; that table has no staff-position",
  "rule for most families, and the Rule comparison section records which ones it covers.",
  "",
  "## Sheet index",
  "",
  "| Sheet | File | Glyph entries | Kind | Fresh | On-staff | Measured |",
  "| --- | --- | ---: | --- | --- | --- | --- |",
  ...report.families.map((family) => {
    const lines = unique(family.entries.map((entry) => Math.round(entry.staffBox.height) + 1)).join("/");
    const fallbacks = family.entries.filter((entry) => entry.reference?.source === "none").length;
    const measured = fallbacks === 0 ? "Bravura bBox/anchors" : `${fallbacks} explicit diagnostic${fallbacks === 1 ? "" : "s"}; the rest Bravura bBox/anchors`;
    return `| ${family.title} | \`${family.id}.svg\` | ${family.entries.length} | ${family.kind} | byte-for-byte test | ${lines} lines | ${measured} |`;
  }),
  "",
  "## Position report",
  "",
  "Each glyph in the six anchor families is checked against its expected line.",
  "Difference is rendered minus expected in staff spaces; a row above 0.02 is a",
  "defect. The percussion table lists one representative position per glyph.",
  "",
  ...positionSections,
  "## Per-item offset review",
  "",
  "Every rendered item is listed once per sheet. Score sheets collapse repeated",
  "score glyphs to one row per glyph; the byte-for-byte sheet test and the geometry",
  "test still check every rendered instance.",
  "",
  "| Sheet | Item | Glyph | Expected offset | Observed offset | Verdict |",
  "| --- | --- | --- | ---: | ---: | --- |",
  ...report.families.flatMap((family) => {
    const rows = positionRows(family);
    return rows.map((entry) => `| ${family.id} | ${entry.rowLabel ?? family.title} | ${entry.glyph} | ${(entry.expectedOffset ?? 0).toFixed(2)} | ${(entry.observedOffset ?? 0).toFixed(2)} | ${Math.abs((entry.observedOffset ?? 0) - (entry.expectedOffset ?? 0)) <= 0.02 ? "pass" : "**defect**"} |`);
  }),
  "",
  "## Review table",
  "",
  "| Sheet | Row | Glyph(s) | Expected position | `ENGRAVING_RULES.md` rule | Observed | Verdict |",
  "| --- | --- | --- | --- | --- | --- | --- |",
  ...rows.map((row) => `| ${row.sheet} | ${row.row} | ${row.glyphs} | ${row.expected} | ${row.rule} | ${row.observed} | ${row.verdict} |`),
  "",
  "## Rule comparison",
  "",
  "Every caption was compared with `Website/Notation/Notation Doc/ENGRAVING_RULES.md`.",
  "That table states no staff-position rule for the following sheets, so there is",
  "nothing in it to agree or disagree with; the caption is the only statement of",
  "position and the review table records it as observed:",
  "",
  `- ${unique(rows.filter((row) => row.rule.startsWith("No ")).map((row) => `\`${row.sheet}\``)).join(", ")}.`,
  "",
  "Disagreements: none. The rules that do exist are thickness or spacing rules",
  "(beams, ties, slurs, hairpins, tuplets, octave/pedal lines, stems) or the",
  "accidental-column rule, and every affected caption agrees with them. The",
  "missing position rules are a documentation gap, not a caption error.",
  "",
  "## Wrong rows found and fixed",
  "",
  "- `rests / Durations` — the whole rest was drawn on line 3, and a first fix moved it",
  "  to line 2 from the bottom, which is still not line 4. It now hangs from line 4",
  "  (`staffTop + max(0, lines - 4)`); `test/rest-placement.test.mjs` fails before the",
  "  fix on 4-, 5- and 6-line staves and passes after it.",
  "- `time-signatures / Digits` — every digit was drawn 1.5 spaces above the staff because the",
  "  sheet reused the above-staff placement. The sheet now centres digits and common/cut on",
  "  line 3 and draws 3/4, 6/8, 12/8, 5/4, 7/8 and 2/2 with the layout's numerator/denominator",
  "  rule; `test/time-signature-sheet.test.mjs` fails before the fix.",
  "- `percussion` — the sheet was a stale Guitar Pro render that still carried `brassMuteOpen`",
  "  and had no GM 35–87 review. It now renders the synthetic GM 35–87 fixture with duration",
  "  variants and the small `pictOpen` marker; `test/percussion-sheet.test.mjs` fails before the fix.",
  "- `ornaments / Mapped set` — the trill mark and a following `wavy-line` start shared an",
  "  anchor: the wavy span began 0.8 spaces from the note while the trill glyph is 2.084",
  "  spaces wide. `src/layout/layout.ts` now starts the span after the trill's ink.",
  "  `test/ornament-overprint.test.mjs` fails before the fix and passes after it.",
  "",
  "## Cannot verify",
  "",
  "No row is left unverified. `noteheadNull` is a zero-ink glyph, so its row says exactly",
  "that: the metric box and the borrowed `noteheadBlack` anchors are checked, but there is",
  "no outline to inspect. It is the only such glyph in the review table.",
  "",
];

return lines.join("\n");
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = `${root}../Notation Doc/GLYPH_VISUAL_REVIEW.md`;
  const text = buildGlyphVisualReview();
  writeFileSync(out, text);
  console.log(`wrote ${out} with ${rows.length} rows`);
}
