#!/usr/bin/env node
/** Optional, manually run Plan/docs guard; intentionally not wired into verify. */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const planPath = path.join(root, "Website/Notation/Notation Plan/NOTATION_ENGINE_PLAN.md");
const surfacePath = path.join(root, "Website/Notation/Notation Doc/PUBLIC_SURFACE.md");
const plan = fs.readFileSync(planPath, "utf8");
const surface = fs.readFileSync(surfacePath, "utf8");

// Only these names are asserted as shipped public APIs. Contract terms such as
// sourceId, host-owned WriterHistory, and planned createScore are not exports.
const shipped = [
  "ScoreDocument", "Fraction", "WrittenDuration", "validateScore",
  "readMusicFile", "readScore", "ScoreCommand", "EditResult",
  "applyCommand", "applyTransaction", "duration", "timingPosition",
  "addTimingPositions", "effectiveTimingDuration", "layoutScore",
  "renderScore", "buildPlaybackTimeline", "exportMusicXml", "exportMidi",
  "exportScore", "createGlyphLibrary",
];
const missing = shipped.filter(name => !surface.split(/\r?\n/).some(line => line.startsWith(`- \`${name}\``)));
if (missing.length) {
  console.error("Curated shipped exports missing from generated public surface:", missing.join(", "));
  process.exit(1);
}
if (/Current[\s\S]{0,120}959\/959/.test(plan)) {
  console.error("Plan contains a stale all-pass test count.");
  process.exit(1);
}
const gateFiles = [
  "Website/Notation/Notation Plan/NOTATION_ENGINE_PLAN.md",
  "Website/Writer/Writer Engine Plan/plan.md",
  "Website/Web/Web Plan/plan.md",
  "Website/Video/Video Engine/Video Engine Plan/plan.md",
  "Website/Video/Drum Video/plan/plan.md",
  "Website/Sound/Sound Plan/PLAN.md",
];
if (plan.includes("RETIREMENT_GATE: CLOSED")) {
  const violations = [];
  for (const file of gateFiles) {
    fs.readFileSync(path.join(root, file), "utf8").split(/\r?\n/).forEach((line, i) => {
      if (/notation-engine\.js/.test(line) && !/historical|inventory|audit|retirement gate/i.test(line)) {
        violations.push(`${file}:${i + 1}`);
      }
    });
  }
  if (violations.length) {
    console.error("Closed retirement gate has legacy references:", violations.join(", "));
    process.exit(1);
  }
}
console.log("Plan consistency check passed.");
