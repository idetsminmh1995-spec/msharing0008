/**
 * Public boundary for the M Sharing Notation Engine.
 *
 * The core remains host-independent: consumers use document/model services
 * without depending on a DOM, video timeline, or writer application.
 */
export const NOTATION_ENGINE_VERSION = "0.1.0";
export { createScore, parseScore, serializeScore, validateScore, } from "./document/model.js";
export { duration, durationValue, greatestCommonDivisor, addTimingPositions, compareTimingPositions, effectiveTimingDuration, subtractTimingPositions, timingPosition, timingPositionValue, } from "./music/primitives.js";
export { transposeScore, transposeScoreByInstrumentInterval, transposeScoreByInstrumentMetadata, } from "./music/transposition.js";
export { parseMusicXml } from "./import/musicxml.js";
export { exportMusicXml } from "./export/musicxml.js";
export { engraveMeasure, engraveScore, } from "./geometry/engraver.js";
export { accidentalGeometry, eventAnchor, eventX, notehead, pitchY, restGeometry, staffGeometry, staffLineY, staffPositionForPitch, stemForNotehead, } from "./geometry/primitives.js";
export { beamForHeads, articulationMark, directionMark, dotForEvent, flagForDuration, flagForStem, lyricMark, textMark, slurBetween, tieBetween, } from "./geometry/marks.js";
export { applyCommand, parseCommand, serializeCommand, } from "./commands/commands.js";
export { applyTransaction } from "./commands/transaction.js";
export { applyHistoryTransaction, applyHistoryCommand, createHistory, redo, undo, } from "./commands/history.js";
export { GLYPH_CATALOG_VERSION, glyphCatalog, glyphDefinition, glyphIdForAccidental, } from "./render/glyphs.js";
export { renderScoreSvg, } from "./render/svg.js";
export { renderScoreLayoutSvg, } from "./render/layout.js";
export { layoutScore, } from "./layout/layout.js";
