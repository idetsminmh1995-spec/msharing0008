import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import * as engine from "../../../../Notation/Notation Engine/dist/index.js";
import { createNotationVideoSource, rasterizeSvg } from "../notation-video-adapter.js";

const font = readFileSync(fileURLToPath(new URL("../../../../Notation/Notation Engine/third_party/bravura/Bravura.otf", import.meta.url)));
const glyphs = engine.createGlyphLibrary(font);
const quarter = engine.makeWrittenDuration(4);
const attributes = engine.makeAttributes({ clef: engine.makeClef("G", 2), key: engine.makeKey(0), time: engine.makeTime(4, 4), tempo: engine.makeTempo(120, 4) });
const measure = engine.makeMeasure({
  id: "m1", number: "1", attributes,
  voices: [engine.makeVoice({ id: "v1", number: 1, events: [
    engine.makeNote({ id: "n1", position: engine.fraction(0, 4), writtenDuration: quarter, pitch: engine.makePitch("C", 0, 4) }),
    engine.makeRest({ id: "r1", position: engine.fraction(1, 4), writtenDuration: quarter }),
  ] })],
});
const score = engine.makeScore({ id: "video-score", title: "Video", parts: [engine.makePart({ id: "p1", name: "Piano", staves: [engine.makeStaff({ id: "s1", number: 1, measures: [measure] })] })] });
const render = engine.renderScore(score, { glyphs });

test("Video adapter accepts RenderResult and keeps source IDs", () => {
  const source = createNotationVideoSource({ render });
  assert.equal(source.kind, "render");
  assert.deepEqual(source.sourceIds, ["n1", "r1"]);
  assert.equal(source.width, 80);
  assert.equal(source.height, 110);
  assert.deepEqual(source.diagnostics, []);
});

test("Video adapter rasterizes a rendered page without DOM or network", () => {
  const source = createNotationVideoSource({ render });
  const first = source.rasterize({ width: 320, height: 440, background: "#ffffff" });
  const second = source.rasterize({ width: 320, height: 440, background: "#ffffff" });
  assert.equal(first.width, 320);
  assert.equal(first.height, 440);
  assert.equal(first.data.length, 320 * 440 * 4);
  assert.deepEqual(first.data, second.data);
  let ink = 0;
  for (let index = 0; index < first.data.length; index += 4) {
    if (first.data[index] < 128 && first.data[index + 3] > 0) ink += 1;
  }
  assert.ok(ink > 100, `expected visible notation ink, got ${ink} pixels`);
});

test("layout JSON is a composition source but cannot be rasterized alone", () => {
  const layout = engine.layoutScore(score);
  const source = createNotationVideoSource({ layout: JSON.stringify(layout) });
  assert.equal(source.kind, "layout");
  assert.equal(source.sourceIds.length, 2);
  assert.equal(source.diagnostics[0].code, "LAYOUT_RASTER_NEEDS_SVG");
  assert.throws(() => source.rasterize(), /Rasterization requires render\.svg/);
});

test("malformed video input is bounded", () => {
  const source = createNotationVideoSource({});
  assert.equal(source.diagnostics[0].code, "MISSING_RENDER_SOURCE");
  assert.throws(() => rasterizeSvg("not svg"), /requires an SVG string/);
  assert.throws(() => rasterizeSvg('<svg viewBox="0 0 10 10"></svg>', { width: 5000, height: 5000, maxPixels: 1000 }), /exceeds 1000 pixels/);
  const malformedLayout = createNotationVideoSource({ layout: "{" });
  assert.equal(malformedLayout.diagnostics[0].code, "INVALID_LAYOUT_JSON");
});

test("rasterizer draws lines, rects, and paths", () => {
  const svg = '<svg viewBox="0 0 10 10"><rect x="1" y="1" width="3" height="3" fill="#000"/><line x1="0" y1="8" x2="10" y2="8" stroke="#000" stroke-width="1"/><path d="M6 1 L9 1 L9 4 Z" fill="#000"/></svg>';
  const bitmap = rasterizeSvg(svg, { width: 100, height: 100, background: "#fff" });
  let ink = 0;
  for (let index = 0; index < bitmap.data.length; index += 4) if (bitmap.data[index] < 128) ink += 1;
  assert.ok(ink > 50);
});

test("notation video timeline distributes pages and holds the requested duration", async () => {
  const { createNotationVideoTimeline } = await import("../notation-video-adapter.js");
  const source = (id) => ({ width: 80, height: 60, sourceIds: [id] });
  const timeline = createNotationVideoTimeline({ pages: [source("a"), source("b"), source("c")] }, { secondsPerPage: 2 });
  assert.equal(timeline.durationSeconds, 6);
  assert.equal(timeline.frames.length, 3);
  assert.deepEqual(timeline.frames.map(({ pageIndex, startSeconds, endSeconds }) => ({ pageIndex, startSeconds, endSeconds })), [
    { pageIndex: 0, startSeconds: 0, endSeconds: 2 },
    { pageIndex: 1, startSeconds: 2, endSeconds: 4 },
    { pageIndex: 2, startSeconds: 4, endSeconds: 6 },
  ]);

  const fitted = createNotationVideoTimeline({ pages: [source("a"), source("b")] }, { durationSeconds: 7 });
  assert.equal(fitted.durationSeconds, 7);
  assert.deepEqual(fitted.frames.map((frame) => frame.startSeconds), [0, 3.5]);
  assert.equal(fitted.frames[1].endSeconds, 7);
});

test("notation video timeline reports an empty source set", async () => {
  const { createNotationVideoTimeline } = await import("../notation-video-adapter.js");
  const timeline = createNotationVideoTimeline({ pages: [] });
  assert.equal(timeline.frames.length, 0);
  assert.equal(timeline.durationSeconds, 0);
  assert.equal(timeline.diagnostics[0].code, "MISSING_RENDER_SOURCE");
});

test("the Web-host copy matches the Video Engine adapter", async () => {
  const { readFileSync } = await import("node:fs");
  const source = readFileSync(new URL("../notation-video-adapter.js", import.meta.url), "utf8");
  const published = readFileSync(new URL("../../../../Web/Web/notation-video-adapter.js", import.meta.url), "utf8");
  assert.equal(published, source);
});

test("the Web-host drum and composition copies match the Video Engine sources", async () => {
  const { readFileSync } = await import("node:fs");
  for (const name of ["drum-kit.js", "drum-visuals.js", "video-composition.js", "video-encoder.js", "video-session.js", "thank-you.js"]) {
    const source = readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
    const published = readFileSync(new URL(`../../../../Web/Web/${name}`, import.meta.url), "utf8");
    assert.equal(published, source);
  }
});

test("composeVideoFrame draws the title strip, metadata cards and notation", async () => {
  const { composeVideoFrame } = await import("../video-composition.js");
  const calls = [];
  const context = {
    fillStyle: "", strokeStyle: "", globalAlpha: 1, lineWidth: 1, font: "", textAlign: "", textBaseline: "",
    fillRect: (...args) => calls.push(["fillRect", ...args]),
    fillText(text, x, y) { calls.push(["fillText", text, x, y, this.fillStyle, this.font]); },
    measureText: (text) => ({ width: text.length * 10 }),
    drawImage: (...args) => calls.push(["drawImage", ...args]),
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    quadraticCurveTo: () => {},
    ellipse: () => {},
    arc: (...args) => calls.push(["arc", ...args]),
    fill: () => calls.push(["fill", context.fillStyle, context.globalAlpha]),
    stroke() { calls.push(["stroke", this.strokeStyle, this.lineWidth]); },
    save: () => {},
    restore: () => {},
  };
  composeVideoFrame(context, {
    width: 1920,
    height: 1080,
    titleOne: "Drum Lesson",
    titleTwo: "M Sharing",
    titleOneSize: 24,
    titleTwoSize: 11,
    titleOneColor: "#00ff00",
    titleTwoColor: "#0000ff",
    meter: "4/4",
    bpm: 30,
    countLabel: "1",
    notationImage: { width: 800, height: 300 },
    logoImage: { width: 64, height: 64 },
  });
  const texts = calls.filter(([kind]) => kind === "fillText").map(([, text]) => text);
  assert.ok(texts.includes("Drum Lesson"));
  assert.ok(texts.includes("M Sharing"));
  assert.ok(texts.includes("TIME"));
  assert.ok(texts.includes("BPM"));
  assert.ok(texts.includes("COUNTS"));
  assert.ok(texts.includes("4/4"));
  assert.ok(texts.includes("30"));
  assert.ok(texts.includes("1"));
  assert.ok(!texts.includes("Kick"));
  assert.ok(!texts.includes("1 / 2"));
  assert.ok(calls.some(([kind, style]) => kind === "stroke" && style === "#FF0006"));
  const images = calls.filter(([kind]) => kind === "drawImage");
  assert.equal(images.length, 2);
  assert.equal(images[0][2], 1920 * 0.012);
  const title = calls.find(([kind, text]) => kind === "fillText" && text === "Drum Lesson");
  assert.ok(title[2] > 1920 * 0.012);
  assert.equal(title[4], "#00ff00");
  assert.match(title[5], /^700 65px/);
  const subtitle = calls.find(([kind, text]) => kind === "fillText" && text === "M Sharing");
  assert.equal(subtitle[4], "#0000ff");
});

test("recordCanvasVideo drives the frame loop and adds the audio track", async () => {
  const { recordCanvasVideo, supportedVideoMimeType } = await import("../video-encoder.js");
  const added = [];
  const stream = { addTrack: (track) => added.push(track) };
  const frames = [];
  let clock = 0;
  let started = false;
  class FakeRecorder {
    static isTypeSupported() { return true; }
    constructor(_stream, options) { this.options = options; }
    start() { this.ondataavailable?.({ data: new Blob(["frame"]) }); }
    stop() { this.onstop?.(); }
  }
  const blob = await recordCanvasVideo({
    canvas: { captureStream: () => stream },
    durationSeconds: 1,
    drawAt: (time) => frames.push(time),
    audioTrack: { kind: "audio" },
    Recorder: FakeRecorder,
    requestFrame: (callback) => { clock += 500; queueMicrotask(callback); },
    now: () => clock,
    onStart: () => { started = true; },
  });
  assert.equal(started, true);
  assert.deepEqual(frames, [0, 0.5, 1]);
  assert.equal(added.length, 1);
  assert.equal(blob.type, "video/webm;codecs=vp9");
  assert.ok(blob.size > 0);
  assert.equal(supportedVideoMimeType(FakeRecorder), "video/webm;codecs=vp9");
  assert.equal(supportedVideoMimeType(null), null);
});

test("canonical score drives playback events and drum hits", async () => {
  const { readMusicFile } = await import("../../../../Notation/Notation Engine/dist/index.js");
  const { buildPlaybackEvents } = await import("../../../../Sound/Sound Engine/dist/index.js");
  const { drumHitsFromEvents } = await import("../drum-visuals.js");
  const xml = readFileSync(fileURLToPath(new URL("../../../../Notation/Notation Engine/test/fixtures/drum-44-30.musicxml", import.meta.url)));
  const read = readMusicFile(xml, { filename: "drum.musicxml" });
  assert.ok(read.score);
  const playback = buildPlaybackEvents(read.score, { defaultTempoBpm: 30 });
  assert.ok(playback.events.length > 0);
  const hits = drumHitsFromEvents(playback.events);
  assert.ok(hits.length > 0);
  const duration = playback.events.reduce((maximum, event) => Math.max(maximum, event.timeSeconds), 0);
  assert.ok(duration > 10);
  assert.ok(hits.every((hit) => hit.padIndex >= 0 && hit.padIndex < 7));
});

test("video duration follows the score and reports a cap", async () => {
  const { resolveVideoDuration } = await import("../notation-video-adapter.js");
  assert.deepEqual(resolveVideoDuration(0), { scoreDurationSeconds: 2.5, durationSeconds: 2.5, capped: false });
  assert.deepEqual(resolveVideoDuration(54), { scoreDurationSeconds: 54, durationSeconds: 54, capped: false });
  assert.deepEqual(resolveVideoDuration(120, { maxSeconds: 60 }), { scoreDurationSeconds: 120, durationSeconds: 60, capped: true });
  assert.deepEqual(resolveVideoDuration(10, { minSeconds: 2, maxSeconds: 8 }), { scoreDurationSeconds: 10, durationSeconds: 8, capped: true });
});
