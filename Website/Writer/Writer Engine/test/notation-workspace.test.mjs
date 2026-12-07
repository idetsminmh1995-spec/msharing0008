import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { createNotationWorkspaceMarkup } from "../notation-workspace.js";

const writerRoot = new URL("../", import.meta.url);
const webRoot = new URL("../../../Web/Web/", import.meta.url);

for (const [sourceName, publishedName] of [
  ["notation-workspace.js", "writer-notation-workspace.js"],
  ["notation-workspace.css", "writer-notation-workspace.css"],
]) {
  test(`${publishedName} is byte-identical to Writer Engine source`, async () => {
    const [source, published] = await Promise.all([
      readFile(new URL(sourceName, writerRoot)),
      readFile(new URL(publishedName, webRoot)),
    ]);
    assert.deepEqual(published, source);
  });
}

test("Editor Header renders the established 28 controls enabled in order after Back", () => {
  const markup = createNotationWorkspaceMarkup();
  const headerStart = markup.indexOf('<header class="writer-editor-header"');
  const headerEnd = markup.indexOf("</header>", headerStart) + "</header>".length;
  assert.ok(headerStart >= 0, "Editor Header should render");
  const header = markup.slice(headerStart, headerEnd);
  const ids = [
    "mode-note-entry", "mode-select",
    "note-64th", "note-32nd", "note-16th", "note-eighth", "note-quarter", "note-half", "note-whole", "note-dotted-quarter", "rest",
    "accidental-double-flat", "accidental-flat", "accidental-natural", "accidental-sharp", "accidental-double-sharp",
    "tie", "beam", "marcato", "accent", "tenuto", "staccato", "tuplet-3-2", "slur", "voice-1", "voice-2", "add-measure", "settings",
  ];
  assert.deepEqual([...header.matchAll(/data-editor-control="([^"]+)"/g)].map(([, id]) => id), ids);
  assert.equal((header.match(/<button class="writer-editor-header__control/g) || []).length, 28);
  assert.ok(header.indexOf("data-editor-header-back") < header.indexOf(`data-editor-control="${ids[0]}"`));
  assert.doesNotMatch(header, /\sdisabled(?:\s|>)/, "Header controls must be enabled");
  assert.match(header, /data-editor-settings/);
  assert.match(header, /data-editor-status role="status" aria-live="polite"/);
});

test("Editor route contains the Engine score surface and no obsolete below-Header UI", async () => {
  const [markup, host] = await Promise.all([
    Promise.resolve(createNotationWorkspaceMarkup()),
    readFile(fileURLToPath(new URL("../../../Web/Web/notation-editor.js", import.meta.url)), "utf8"),
  ]);
  for (const oldSurface of ["data-score-canvas", "data-score-viewport", "writer-workspace__body", "writer-inspector", "writer-sound-disclosure", "data-diagnostic-list"]) {
    assert.ok(!markup.includes(oldSurface), `Unexpected old visible surface: ${oldSurface}`);
  }
  assert.match(markup, /data-editor-score-surface/);
  assert.match(markup, /data-editor-score-pages/);
  assert.match(host, /engraveScore\(documentModel\)/);
  assert.match(host, /layoutScore\(engraved\.geometry/);
  assert.match(host, /renderScoreLayoutSvg\(engraved\.geometry/);
  assert.match(host, /editor\.setNotation\(renderNotation\(\)\)/);
});

test("Bottom Bar is compact, fixed to the viewport, and adds no controls", async () => {
  const [markup, css] = await Promise.all([
    Promise.resolve(createNotationWorkspaceMarkup()),
    readFile(new URL("notation-workspace.css", writerRoot), "utf8"),
  ]);
  const barStart = markup.indexOf('<footer class="writer-editor-bottom-bar"');
  const barEnd = markup.indexOf("</footer>", barStart) + "</footer>".length;
  assert.ok(barStart > markup.indexOf("data-editor-score-pages"), "Bottom Bar should follow the score surface");
  const bar = markup.slice(barStart, barEnd);
  assert.match(bar, /data-editor-bottom-bar/);
  assert.match(bar, /Notation Editor/);
  assert.doesNotMatch(bar, /<button\b/, "No unspecified controls should be invented");
  const rule = css.match(/\.writer-editor-bottom-bar\s*\{([^}]+)\}/)?.[1] || "";
  assert.match(rule, /position:\s*fixed/);
  assert.match(rule, /bottom:\s*0/);
  assert.match(rule, /height:\s*calc\(32px \+ env\(safe-area-inset-bottom\)\)/);
  assert.match(rule, /z-index:\s*8/);
  assert.match(css, /padding:\s*22px 18px calc\(44px \+ env\(safe-area-inset-bottom\)\)/);
});

test("Header stays pinned under Main Header and follows shared theme variables", async () => {
  const css = await readFile(new URL("notation-workspace.css", writerRoot), "utf8");
  assert.match(css, /position:\s*fixed/);
  assert.match(css, /top:\s*var\(--header-height\)/);
  for (const token of ["--surface", "--surface-muted", "--ink", "--muted-ink", "--header-border", "--accent"]) {
    assert.ok(css.includes(`var(${token})`), `Expected shared theme token ${token}`);
  }
  assert.match(css, /overflow-x:\s*auto/);
  assert.doesNotMatch(css, /#(?:2d2d30|ebebeb|1e1e1e)/i, "Do not hard-code the old dark Header palette");
});

test("host routes notation actions through Engine history and persists local drafts", async () => {
  const source = await readFile(fileURLToPath(new URL("../../../Web/Web/notation-editor.js", import.meta.url)), "utf8");
  for (const contract of [
    "onEditorControl: (id) => handleEditorControl(id)",
    "onBack: () => window.location.assign(\"notation-lab.html\")",
    "applyHistoryCommand(history",
    "applyHistoryTransaction(history, commands)",
    "const activeTarget = selectedEditorTarget()",
    "const measureId = selection.measureId || activeTarget?.measure.id",
    "const voiceId = selection.voiceId || activeTarget?.voice.id",
    'type: "insert-event"',
    'type: "replace-event"',
    'type: "add-measure"',
    'type: "add-voice"',
    "beamMarkers:",
    "tieStart: true",
    "slurStart: true",
    "tuplet: { actual: 3, normal: 2 }",
    "articulations:",
    "localStorage.setItem(DRAFT_KEY",
  ]) assert.ok(source.includes(contract), `Missing host action contract: ${contract}`);
  assert.ok(source.includes("applyHistoryCommand(history, {"));
});

test("Notation Lab still hands off local files without uploading them", async () => {
  const [lab, host] = await Promise.all([
    readFile(fileURLToPath(new URL("../../../Web/Web/notation-lab.js", import.meta.url)), "utf8"),
    readFile(fileURLToPath(new URL("../../../Web/Web/notation-editor.js", import.meta.url)), "utf8"),
  ]);
  for (const contract of ["indexedDB.open(handoffDbName, 1)", "put(file, 'pending-file')", "await saveLocalFileHandoff(file)", "window.location.assign('notation-editor.html')"]) {
    assert.ok(lab.includes(contract), `Missing local-file handoff contract: ${contract}`);
  }
  for (const contract of ["indexedDB.open(HANDOFF_DB_NAME, 1)", 'store.get("pending-file")', 'store.delete("pending-file")', "await openLocalFile(pendingFile)"]) {
    assert.ok(host.includes(contract), `Missing Editor file-consumption contract: ${contract}`);
  }
  assert.ok(!lab.includes("fetch(file"), "The selected file must not be uploaded");
});

test("Editor Open reads and renders the handoff with the standalone Notation Engine", async () => {
  const [host, workspace] = await Promise.all([
    readFile(fileURLToPath(new URL("../../../Web/Web/notation-editor.js", import.meta.url)), "utf8"),
    readFile(new URL("../notation-workspace.js", import.meta.url), "utf8"),
  ]);
  for (const contract of [
    'new URL("./notation-engine-public.js?v=1.0.0", import.meta.url)',
    "new Uint8Array(await file.arrayBuffer())",
    "engine.readMusicFile(bytes, { filename: file.name })",
    "engine.validateScore(parsed.score)",
    "engine.renderSvg(parsed.score",
    "engine.checkDisplaySoundConsistency(parsed.score)",
    'store.delete("pending-file")',
    "await openLocalFile(pendingFile)",
    "display-only in this flow",
  ]) assert.ok(host.includes(contract), `Missing standalone import contract: ${contract}`);
  assert.doesNotMatch(host, /parseMusicXml\(/, "The Open-file path must not call the legacy Web parser");
  assert.ok(workspace.includes("page.label || `Notation page ${index + 1}`"), "Imported Engine output should have an accessible canvas label");
});

test("Notation Lab accepts the current standalone Engine reader formats", async () => {
  const [html, lab] = await Promise.all([
    readFile(fileURLToPath(new URL("../../../Web/Web/notation-lab.html", import.meta.url)), "utf8"),
    readFile(fileURLToPath(new URL("../../../Web/Web/notation-lab.js", import.meta.url)), "utf8"),
  ]);
  for (const extension of [".musicxml", ".xml", ".mxl", ".abc", ".mei", ".mscx", ".mscz", ".mid", ".midi"]) {
    assert.ok(html.includes(extension), `File picker should accept ${extension}`);
    assert.ok(lab.includes(extension.slice(1)), `Local handoff should allow ${extension}`);
  }
});
