import { parseMusicXml } from "./notation-engine.js";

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
  const legacy = parseMusicXml(source);
  const engine = globalThis.MSharingNotationEngine;
  if (!engine) {
    return {
      view, document: legacy.document, pages: [],
      diagnostics: [...legacy.diagnostics, { code: "NOTATION_ENGINE_MISSING", severity: "error", message: "The Notation Engine browser bundle is not loaded." }],
    };
  }

  const glyphs = await loadGlyphs();
  const read = engine.readMusicFile(new TextEncoder().encode(source), { filename: "studio.musicxml" });
  if (!read.score) {
    return { view, document: legacy.document, pages: [], diagnostics: [...legacy.diagnostics, ...read.diagnostics] };
  }

  const measureCount = Math.max(1, ...read.score.parts.map((part) => Math.max(0, ...part.staves.map((staff) => staff.measures.length))));
  const includeHeader = options.includeHeader !== false;
  const layoutOptions = view === "page"
    ? { pageWidth: 80, pageHeight: 110, margin: 4, maxMeasuresPerSystem: 4, includeHeader }
    : {
        pageWidth: Math.max(80, measureCount * 24 + 8),
        pageHeight: 60,
        margin: 4,
        maxMeasuresPerSystem: measureCount,
        systemGap: 0,
        includeHeader,
      };
  const layout = engine.layoutScore(read.score, { ...layoutOptions, glyphs: glyphMetrics(glyphs) });
  const pages = layout.pages.map((page) => ({
    pageIndex: page.index,
    svg: engine.renderPageSvg(layout, page.index, { glyphs, title: "Drum Studio notation", ...(options.ink === undefined ? {} : { ink: options.ink }) }),
  }));

  return {
    view,
    document: legacy.document,
    canonical: read.score,
    layout,
    pages,
    diagnostics: [...read.diagnostics, ...layout.diagnostics],
  };
}
