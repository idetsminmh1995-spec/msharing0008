import { createHash } from "node:crypto";
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  buildPlaybackTimeline,
  layoutScore,
  readMusicFile,
  renderPageSvg,
  renderScore,
} from "../dist/index.js";

const hash = (value) => createHash("sha256").update(value).digest("hex");
const codes = (diagnostics) => [...new Set(diagnostics.map((diagnostic) => diagnostic.code))].sort();

export function corpusFiles(root) {
  const files = [];
  for (const directory of ["musescore", "musicxml", "guitarpro"]) {
    for (const name of readdirSync(join(root, directory)).sort()) {
      if (statSync(join(root, directory, name)).isFile()) files.push({ key: `${directory}/${name}`, directory, name, path: join(root, directory, name) });
    }
  }
  return files;
}

export function inspectCorpusFile(bytes, filename, glyphs) {
  const read = readMusicFile(bytes, { filename });
  if (!read.score) throw new Error(`${filename} produced no score: ${JSON.stringify(read.diagnostics.slice(0, 3))}`);
  const layout = layoutScore(read.score);
  const rendered = renderScore(read.score, { glyphs, title: read.score.title });
  const timeline = buildPlaybackTimeline(read.score);
  const pages = layout.pages.map((page) => renderPageSvg(layout, page.index, { glyphs, title: read.score.title }));
  const metrics = {
    format: read.format,
    parts: read.score.parts.length,
    staves: read.score.parts.reduce((total, part) => total + part.staves.length, 0),
    measures: read.score.parts.reduce((total, part) => total + part.staves.reduce((count, staff) => count + staff.measures.length, 0), 0),
    events: layout.events.length,
    pages: layout.pages.length,
    systems: layout.systems.length,
    sourceMap: rendered.sourceMap.length,
    symbols: layout.symbols.length,
    marks: layout.marks.length,
    lyrics: layout.lyrics.length,
    chordSymbols: layout.chordSymbols.length,
    spans: layout.spans.length,
    beams: layout.beams.length,
    tuplets: layout.tuplets.length,
    notes: timeline.notes.length,
    durationTicks: timeline.durationTicks,
    tracks: timeline.tracks.length,
    attacksByTrack: timeline.tracks.map((track) => ({ partId: track.partId, staffNumber: track.staffNumber, attacks: track.notes.length })),
    svgSha256: hash(rendered.svg),
    pageSha256: pages.map(hash),
    diagnostics: {
      read: codes(read.diagnostics),
      layout: codes(layout.diagnostics),
      playback: codes(timeline.diagnostics),
    },
  };
  return { read, layout, rendered, timeline, pages, metrics };
}
