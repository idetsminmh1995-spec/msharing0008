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
  const denseMeasure = Math.max(0, ...read.score.parts.flatMap((part) => part.staves.flatMap((staff) => staff.measures.map((measure) => Math.max(0, ...measure.voices.map((voice) => voice.events.length))))));
  const defaultMeasuresPerSystem = denseMeasure > 8 ? 4 : 8;
  const measuresPerSystem = view === "page" ? 4 : Math.min(measureCount, options.maxMeasuresPerSystem ?? defaultMeasuresPerSystem);
  const staffHeight = view === "page" ? 4 : (options.staffHeight ?? Math.max(5, Math.min(9, measuresPerSystem + 1)));
  const layoutOptions = view === "page"
    ? { pageWidth: 80, pageHeight: 110, margin, maxMeasuresPerSystem: measuresPerSystem, includeHeader }
    : {
        pageWidth: Math.max(80, measuresPerSystem * 24 + 8),
        pageHeight: options.pageHeight ?? 1200,
        margin,
        staffHeight,
        maxMeasuresPerSystem: measuresPerSystem,
        maxSystemsPerPage: options.maxSystemsPerPage ?? 1,
        systemGap: 4,
        includeHeader,
      };
  const layout = engine.layoutScore(read.score, { ...layoutOptions, glyphs: glyphMetrics(glyphs) });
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
