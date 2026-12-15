import { readNotationFile } from "./notation-file.js?v=ba0c97486f95";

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

/**
 * The Studio layout is a host decision, not a property of the file format.
 * A MusicXML file may carry <print> distances and forced breaks that a MIDI
 * file cannot, so those fields are removed before a Studio render.
 */
function withoutFileLayout(score) {
  const { layout: _layout, ...rest } = score;
  return {
    ...rest,
    parts: score.parts.map((part) => ({
      ...part,
      staves: part.staves.map((staff) => ({
        ...staff,
        measures: staff.measures.map((measure) => {
          const { spacing: _spacing, layoutBreak: _layoutBreak, ...normalized } = measure;
          return normalized;
        }),
      })),
    })),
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
  const read = readNotationFile(source, { filename: options.filename ?? "studio.musicxml", title: options.title });
  if (!read.score) {
    return { view, score: null, pages: [], diagnostics: read.diagnostics };
  }

  const measureCount = Math.max(1, ...read.score.parts.map((part) => Math.max(0, ...part.staves.map((staff) => staff.measures.length))));
  const includeHeader = options.includeHeader !== false;
  const margin = 4;
  const measuresPerSystem = Math.min(measureCount, options.maxMeasuresPerSystem ?? 8);
  const pageWidth = options.pageWidth ?? 80;
  const pageHeight = options.pageHeight ?? (view === "page" ? (pageWidth * 297) / 210 : 1200);
  const staffHeight = options.staffHeight ?? 4;
  const layoutOptions = view === "page"
    ? {
        pageWidth,
        pageHeight,
        margin,
        staffHeight,
        maxMeasuresPerSystem: measuresPerSystem,
        maxSystemsPerPage: options.maxSystemsPerPage,
        systemGap: options.systemGap,
        includeHeader,
      }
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
  const layoutSource = options.ignoreFileLayout === true ? withoutFileLayout(read.score) : read.score;
  const layout = engine.layoutScore(layoutSource, { ...layoutOptions, glyphs: glyphMetrics(glyphs) });
  const trimmedPages = layout.pages.map((page) => {
    if (options.trimPage !== true) return page;
    const systems = layout.systems.filter((system) => system.pageIndex === page.index);
    if (systems.length === 0) return page;
    const contentBottom = Math.max(...systems.map((system) => system.y + system.height));
    const minimumSystemHeight = Math.max(...systems.map((system) => system.height)) + 16;
    const minimumHeight = options.ignoreFileLayout === true ? minimumSystemHeight : 0;
    return { ...page, height: Math.min(page.height, Math.max(contentBottom + 6, minimumHeight)) };
  });
  const trimmedLayout = { ...layout, pages: trimmedPages };
  const pages = trimmedLayout.pages.map((page) => ({
    pageIndex: page.index,
    svg: engine.renderPageSvg(trimmedLayout, page.index, { glyphs, title: "Drum Studio notation", ...(options.ink === undefined ? {} : { ink: options.ink }) }),
  }));

  return {
    view,
    score: read.sourceScore ?? read.score,
    layout,
    pages,
    diagnostics: [...read.diagnostics, ...layout.diagnostics],
  };
}
