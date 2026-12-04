import { engraveScore, layoutScore, parseMusicXml, renderScoreLayoutSvg } from "./notation-engine/index.js";

export function renderMusicXmlPreview(source, selectedView = "horizontal") {
  const view = selectedView === "page" ? "page" : "horizontal";
  const parsed = parseMusicXml(source);
  if (!parsed.document) {
    return { view, document: null, pages: [], diagnostics: [...parsed.diagnostics] };
  }

  const engraved = engraveScore(parsed.document);
  const measureCount = Math.max(0, ...engraved.geometry.staves.map((staff) => staff.measures.length));
  const largestStaffWidth = Math.max(
    0,
    ...engraved.geometry.staves.map((staff) => staff.measures.reduce((width, measure) => width + measure.bounds.width, 0)),
  );
  const horizontalSystemWidth = Math.max(720, largestStaffWidth + Math.max(0, measureCount - 1) * 8 + 1);
  const layoutOptions = view === "page"
    ? { mode: "page", systemWidth: 720, pageWidth: 800, pageHeight: 1000 }
    : {
        mode: "continuous",
        systemWidth: horizontalSystemWidth,
        pageWidth: horizontalSystemWidth + 80,
        pageHeight: Math.max(1000, engraved.geometry.bounds.height + 80),
        systemGap: 0,
      };
  const laidOut = layoutScore(engraved.geometry, layoutOptions);
  const rendered = renderScoreLayoutSvg(engraved.geometry, laidOut.layout, {
    document: parsed.document,
    title: "Drum Studio notation",
    description: `MusicXML score rendered in ${view} layout`,
  });

  return {
    view,
    document: parsed.document,
    pages: rendered.pages,
    diagnostics: [...parsed.diagnostics, ...engraved.diagnostics, ...laidOut.diagnostics, ...rendered.diagnostics],
  };
}
