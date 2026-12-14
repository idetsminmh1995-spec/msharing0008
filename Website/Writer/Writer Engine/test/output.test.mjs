import assert from "node:assert/strict";
import { test } from "node:test";
import { buildPrintDocument, createExportPlan, exportFileName } from "../output.js";

const pages = [
  { index: 0, width: 80, height: 110, svg: "<svg viewBox=\"0 0 80 110\"><rect width=\"1\" height=\"1\"/></svg>" },
  { index: 1, width: 80, height: 110, svg: "<svg viewBox=\"0 0 80 110\"><circle r=\"1\"/></svg>" },
];

test("export plans name PDF and PNG pages and keep the Notation SVG untouched", () => {
  const pdf = createExportPlan(pages, { title: "My Score", format: "pdf" });
  assert.equal(pdf.format, "pdf");
  assert.deepEqual(pdf.pages.map((page) => page.fileName), ["my-score-1.pdf", "my-score-2.pdf"]);
  assert.equal(pdf.pages[0].svg, pages[0].svg);
  const png = createExportPlan(pages, { title: "My Score", format: "png", scale: 3 });
  assert.equal(png.scale, 3);
  assert.deepEqual(png.pages.map((page) => page.fileName), ["my-score-1.png", "my-score-2.png"]);
  assert.equal(exportFileName("My Score", "png", 0, 1), "my-score.png");
});

test("the print document is A4 by default and escapes the title", () => {
  const plan = createExportPlan([pages[0]], { title: "A & B <Score>" });
  const html = buildPrintDocument(plan);
  assert.match(html, /@page \{ size: 210mm 297mm; margin: 0; \}/);
  assert.match(html, /A &amp; B &lt;Score&gt;/);
  assert.match(html, /<svg viewBox="0 0 80 110">/);
});

test("an empty plan and an unknown format are refused", () => {
  assert.throws(() => createExportPlan([], { format: "pdf" }), /at least one rendered page/);
  assert.throws(() => createExportPlan(pages, { format: "svg" }), /Unsupported output format/);
});
