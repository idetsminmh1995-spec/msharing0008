import type { Diagnostic, ScoreDocument } from "./model.js";
import { buildPlaybackTimeline } from "./timeline/build.js";
import { buildNotationGeometry } from "./geometry/build.js";

export interface ConsistencyResult {
  readonly ok: boolean;
  readonly missingInTimeline: readonly string[];
  readonly missingInNotation: readonly string[];
  readonly diagnostics: readonly Diagnostic[];
}

export function checkDisplaySoundConsistency(score: ScoreDocument): ConsistencyResult {
  const timeline = buildPlaybackTimeline(score);
  const geometry = buildNotationGeometry(score);
  const diagnostics: Diagnostic[] = [];
  const timelineIds = new Set<string>();
  for (const event of timeline.events) for (const sourceId of event.sourceIds) timelineIds.add(sourceId);
  const drawnIds = new Set(geometry.notes.map((note) => note.sourceId));
  const missingInTimeline = [...drawnIds].filter((id) => !timelineIds.has(id)).sort();
  const missingInNotation = [...timelineIds].filter((id) => !drawnIds.has(id)).sort();
  if (timeline.diagnostics.some((entry) => entry.severity === "error")) {
    diagnostics.push({ code: "DISPLAY_SOUND_SCORE_INVALID", severity: "error", message: "The score has validation errors; display-sound consistency cannot be proven", path: "score" });
  }
  if (missingInTimeline.length > 0 || missingInNotation.length > 0) {
    diagnostics.push({
      code: "DISPLAY_SOUND_MISMATCH",
      severity: "error",
      message: `Drawn notes missing from the timeline: ${missingInTimeline.join(", ") || "none"}; timeline notes missing from the notation: ${missingInNotation.join(", ") || "none"}`,
      path: "score",
    });
  }
  return {
    ok: diagnostics.length === 0,
    missingInTimeline,
    missingInNotation,
    diagnostics,
  };
}
