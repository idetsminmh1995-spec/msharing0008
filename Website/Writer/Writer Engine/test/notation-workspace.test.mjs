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

test("workspace markup exposes the approved score, notation and sound controls", () => {
  const markup = createNotationWorkspaceMarkup();
  for (const contract of [
    'aria-label="Notation Editor workspace"',
    'data-action="open"',
    'data-action="insert-note"',
    'data-action="insert-rest"',
    'data-action="undo"',
    'data-action="redo"',
    'data-view',
    'data-measure',
    'data-voice',
    'data-action="load-sound"',
    'data-action="play"',
    'data-action="stop"',
    "215,614,036 bytes",
    'data-score-canvas',
    'data-diagnostic-list',
  ]) assert.ok(markup.includes(contract), `Missing workspace contract: ${contract}`);
  assert.ok(markup.includes('accept=".xml,.musicxml,application/vnd.recordare.musicxml+xml,application/vnd.recordare.musicxml"'));
});

test("Editor Header places Back before the confirmed screenshot icons as action-neutral placeholders", () => {
  const markup = createNotationWorkspaceMarkup();
  const headerStart = markup.indexOf('<header class="writer-editor-header"');
  const headerEnd = markup.indexOf("</header>", headerStart) + "</header>".length;
  const workspaceTopbar = markup.indexOf('<div class="writer-workspace__topbar">');
  assert.ok(headerStart >= 0 && headerStart < workspaceTopbar, "Editor Header must lead the workspace beneath the site Main Header");
  const header = markup.slice(headerStart, headerEnd);
  assert.ok(header.indexOf("data-editor-header-back") < header.indexOf('data-editor-control="control-01"'), "Back must precede the first screenshot pictogram");
  assert.deepEqual([...header.matchAll(/data-editor-control="(control-\d+)"/g)].map(([, id]) => id),
    Array.from({ length: 28 }, (_, index) => `control-${String(index + 1).padStart(2, "0")}`));
  const controls = [...header.matchAll(/<button class="writer-editor-header__control[^>]*>/g)].map(([tag]) => tag);
  assert.equal(controls.length, 28);
  assert.ok(controls.every((tag) => /\sdisabled>/.test(tag)), "pictogram controls must remain disabled until their actions are confirmed");
  assert.doesNotMatch(header, /data-action=/, "actions must not be guessed before the user confirms them");
  assert.doesNotMatch(header, /data-editor-icon=/, "ambiguous pictograms must use neutral identifiers");
  assert.match(header, /Back; destination not assigned/);
  assert.match(header, /meaning and action not confirmed/);
});

test("host adapter consumes public Notation and Sound Engine APIs and stores drafts locally", async () => {
  const source = await readFile(fileURLToPath(new URL("../../../Web/Web/notation-editor.js", import.meta.url)), "utf8");
  for (const contract of [
    "createScore(",
    "parseMusicXml(",
    "engraveScore(",
    "layoutScore(",
    "renderScoreLayoutSvg(",
    "applyHistoryCommand(",
    "changeHistory(undo)",
    "changeHistory(redo)",
    "new R2SoundFontLoader(",
    "new SpessaSynthBrowserBackend(",
    "new SoundEngine(",
    "soundEngine.play(",
    "soundEngine.stop(",
    "item.timeSeconds",
    "window.setTimeout(",
    "localStorage.setItem(DRAFT_KEY",
  ]) assert.ok(source.includes(contract), `Missing host API integration: ${contract}`);
  assert.ok(source.includes("new URL(\"./spessasynth_processor.min.js\", import.meta.url)"));
});

test("Notation Lab passes a selected file through local IndexedDB without upload", async () => {
  const [lab, host] = await Promise.all([
    readFile(fileURLToPath(new URL("../../../Web/Web/notation-lab.js", import.meta.url)), "utf8"),
    readFile(fileURLToPath(new URL("../../../Web/Web/notation-editor.js", import.meta.url)), "utf8"),
  ]);
  for (const contract of ["indexedDB.open(handoffDbName, 1)", "put(file, 'pending-file')", "await saveLocalFileHandoff(file)", "window.location.assign('notation-editor.html')"]) {
    assert.ok(lab.includes(contract), `Missing local-file handoff contract: ${contract}`);
  }
  for (const contract of ["indexedDB.open(HANDOFF_DB_NAME, 1)", "store.get(\"pending-file\")", "store.delete(\"pending-file\")", "await openLocalFile(pendingFile)"]) {
    assert.ok(host.includes(contract), `Missing Editor file-consumption contract: ${contract}`);
  }
  assert.ok(!lab.includes("fetch(file"), "The selected file must not be uploaded");
});
