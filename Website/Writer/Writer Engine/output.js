const OUTPUT_FORMATS = new Set(["pdf", "png"]);

function positive(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function slug(value) {
  return String(value ?? "score")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "score";
}

function xml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function exportFileName(title, format, index, total) {
  if (!OUTPUT_FORMATS.has(format)) throw new RangeError(`Unsupported output format: ${String(format)}`);
  const suffix = total > 1 ? `-${String(index + 1).padStart(String(total).length, "0")}` : "";
  return `${slug(title)}${suffix}.${format}`;
}

export function createExportPlan(pages, options = {}) {
  if (!Array.isArray(pages) || pages.length === 0) throw new RangeError("An output plan needs at least one rendered page");
  const format = options.format ?? "pdf";
  if (!OUTPUT_FORMATS.has(format)) throw new RangeError(`Unsupported output format: ${String(format)}`);
  const title = String(options.title ?? "Score");
  const normalized = pages.map((page, index) => {
    if (typeof page?.svg !== "string" || page.svg.length === 0) throw new TypeError(`Page ${index + 1} has no SVG`);
    return {
      index: Number.isInteger(page.index) ? page.index : index,
      width: positive(page.width, 80),
      height: positive(page.height, 110),
      svg: page.svg,
      fileName: exportFileName(title, format, index, pages.length),
    };
  });
  return {
    format,
    title,
    fileName: exportFileName(title, format, 0, 1),
    pageWidthMm: positive(options.pageWidthMm, 210),
    pageHeightMm: positive(options.pageHeightMm, 297),
    scale: positive(options.scale, 2),
    background: String(options.background ?? "#ffffff"),
    pages: normalized,
  };
}

/** Printable HTML for the host's print-to-PDF step. PNG is rasterized by the host from the same pages. */
export function buildPrintDocument(plan) {
  if (plan === null || typeof plan !== "object" || !Array.isArray(plan.pages) || plan.pages.length === 0) {
    throw new TypeError("buildPrintDocument requires an export plan");
  }
  const pages = plan.pages.map((page) => `<section class="score-page">${page.svg}</section>`).join("\n");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${xml(plan.title)}</title>
<style>
@page { size: ${plan.pageWidthMm}mm ${plan.pageHeightMm}mm; margin: 0; }
html, body { margin: 0; padding: 0; background: ${xml(plan.background)}; }
.score-page { width: ${plan.pageWidthMm}mm; height: ${plan.pageHeightMm}mm; page-break-after: always; break-after: page; overflow: hidden; }
.score-page:last-child { page-break-after: auto; break-after: auto; }
.score-page svg { display: block; width: 100%; height: 100%; }
</style>
</head>
<body>
${pages}
</body>
</html>`;
}
