import { toCanonicalScore, toWriterDocument } from "./writer-score-adapter.js?v=8e7a90b41e2a";

let glyphPromise;

function loadGlyphs() {
  glyphPromise ??= (async () => {
    const engine = globalThis.MSharingNotationEngine;
    if (!engine) throw new Error("Notation Engine browser bundle is missing");
    const response = await fetch(new URL("Bravura.otf?v=2026-12-07l", import.meta.url));
    if (!response.ok) throw new Error(`Bravura.otf returned ${response.status}`);
    return engine.createGlyphLibrary(await response.arrayBuffer());
  })();
  return glyphPromise;
}

function glyphMetrics(glyphs) {
  return (name) => {
    const glyph = glyphs.glyph(name);
    return { bBox: glyph.bBox, advanceWidth: glyph.advanceWidth, anchors: glyph.anchors };
  };
}

export async function renderMusicXmlPreview(source, selectedView = "horizontal", options = {}) {
  const view = selectedView === "page" ? "page" : "horizontal";
  const engine = globalThis.MSharingNotationEngine;
  if (!engine) {
    return {
      view, score: null, pages: [],
      diagnostics: [{ code: "NOTATION_ENGINE_MISSING", severity: "error", message: "The Notation Engine browser bundle is not loaded." }],
    };
  }

  const glyphs = await loadGlyphs();
  const read = engine.readMusicFile(new TextEncoder().encode(source), { filename: "studio.musicxml" });
  if (!read.score) {
    return { view, score: null, pages: [], diagnostics: read.diagnostics };
  }

  const measureCount = Math.max(1, ...read.score.parts.map((part) => Math.max(0, ...part.staves.map((staff) => staff.measures.length))));
  const includeHeader = options.includeHeader !== false;
  const margin = 4;
  const measuresPerSystem = Math.min(measureCount, options.maxMeasuresPerSystem ?? 8);
  const pageWidth = options.pageWidth ?? 80;
  const pageHeight = options.pageHeight ?? (view === "page" ? (80 * 297) / 210 : 1200);
  const staffHeight = options.staffHeight ?? 4;
  const layoutOptions = view === "page"
    ? { pageWidth, pageHeight, margin, staffHeight, maxMeasuresPerSystem: measuresPerSystem, includeHeader }
    : {
        pageWidth,
        pageHeight,
        margin,
        staffHeight,
        maxMeasuresPerSystem: measuresPerSystem,
        maxSystemsPerPage: options.maxSystemsPerPage ?? 1,
        systemGap: options.systemGap ?? 6,
        includeHeader,
      };
  const document = toWriterDocument(read.score);
  const score = toCanonicalScore(document, engine);
  const layout = engine.layoutScore(score, { ...layoutOptions, glyphs: glyphMetrics(glyphs) });
  const trimmedPages = layout.pages.map((page) => {
    if (view === "page" || options.trimPage !== true) return page;
    const systems = layout.systems.filter((system) => system.pageIndex === page.index);
    if (systems.length === 0) return page;
    const contentBottom = Math.max(...systems.map((system) => system.y + system.height));
    return { ...page, height: Math.min(page.height, contentBottom + 6) };
  });
  const trimmedLayout = { ...layout, pages: trimmedPages };
  const pages = trimmedLayout.pages.map((page) => ({
    pageIndex: page.index,
    svg: engine.renderPageSvg(trimmedLayout, page.index, { glyphs, title: "Drum Studio notation", ...(options.ink === undefined ? {} : { ink: options.ink }) }),
  }));

  return {
    view,
    score: read.score,
    layout,
    pages,
    diagnostics: [...read.diagnostics, ...layout.diagnostics],
  };
}
