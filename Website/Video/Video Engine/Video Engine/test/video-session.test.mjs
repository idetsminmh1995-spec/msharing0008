import assert from "node:assert/strict";
import test from "node:test";
import { composeSnapshotFrame, countLabelAtTime, createExportSnapshot, cursorAtTime, pageIndexAtTime } from "../video-session.js";
import { frameAtTime, createNotationVideoTimeline } from "../notation-video-adapter.js";
import { recordCanvasVideo, supportedVideoMimeType } from "../video-encoder.js";

function fakeContext() {
  const calls = [];
  const context = {
    fillStyle: "", strokeStyle: "", globalAlpha: 1, lineWidth: 1, font: "", textAlign: "", textBaseline: "",
    clearRect: (...args) => calls.push(["clearRect", ...args]),
    fillRect: (...args) => calls.push(["fillRect", ...args]),
    fillText(text, x, y) { calls.push(["fillText", text, x, y]); },
    measureText: (text) => ({ width: text.length * 10 }),
    drawImage: (...args) => calls.push(["drawImage", ...args]),
    beginPath: () => {}, closePath: () => {}, moveTo: () => {}, lineTo: () => {}, arc: () => {}, strokeRect: () => {}, setLineDash: () => {},
    quadraticCurveTo: () => {}, ellipse: () => {}, fill: () => {}, stroke: () => {},
    save: () => {}, restore: () => {},
  };
  return { context, calls };
}

test("export snapshot is immutable and ignores later form changes", () => {
  const input = {
    width: 1920,
    height: 1080,
    titleOne: "First",
    titleTwo: "Second",
    durationSeconds: 10,
    meter: { display: "4/4", beatCount: 4, beatUnit: 4 },
    bpm: 120,
    timeline: { durationSeconds: 10, frames: [{ index: 0, pageIndex: 0, startSeconds: 0, endSeconds: 5 }, { index: 1, pageIndex: 1, startSeconds: 5, endSeconds: 10 }] },
    cursorEvents: [{ time: 0, pageIndex: 0, x: 10, top: 5, bottom: 15 }],
  };
  const snapshot = createExportSnapshot(input);
  assert.equal(snapshot.titleOne, "First");
  assert.equal(Object.isFrozen(snapshot), true);
  assert.equal(Object.isFrozen(snapshot.timeline.frames), true);
  input.titleOne = "Changed";
  input.timeline.frames[0].endSeconds = 99;
  assert.equal(snapshot.titleOne, "First");
  assert.equal(snapshot.timeline.frames[0].endSeconds, 5);
  assert.throws(() => { snapshot.titleOne = "Changed"; }, TypeError);
});

test("Metronome snapshots render through the shared frame composer", () => {
  const snapshot = createExportSnapshot({
    width: 960,
    height: 540,
    ratioName: "16:9",
    durationSeconds: 4,
    musicDurationSeconds: 4,
    bpm: 120,
    meter: { display: "4/4", beatCount: 4, beatUnit: 4 },
    metronome: { design: 6, ratio: "16:9", beatCount: 4 },
  });
  assert.deepEqual(snapshot.metronome, { design: 6, ratio: "16:9", beatCount: 4 });
  assert.equal(Object.isFrozen(snapshot.metronome), true);
  const { context } = fakeContext();
  const first = composeSnapshotFrame(context, snapshot, 0);
  const second = composeSnapshotFrame(context, snapshot, 0.5);
  assert.equal(first.phase, "metronome");
  assert.equal(first.metronome.beat, 1);
  assert.equal(first.metronome.accent, true);
  assert.equal(second.metronome.beat, 2);
  assert.equal(second.metronome.accent, false);
  assert.equal(second.metronome.designName, "sweep-arc");
});

test("page notation can fit to width and crop around the cursor", () => {
  const image = { width: 800, height: 500 };
  const snapshot = createExportSnapshot({
    width: 1920,
    height: 1080,
    durationSeconds: 10,
    notationImages: [image],
    notationFit: "width",
    cursorEvents: [{ time: 0, pageIndex: 0, pageWidth: 800, x: 100, top: 200, bottom: 240 }],
  });
  assert.equal(snapshot.notationFit, "width");
  const { context, calls } = fakeContext();
  composeSnapshotFrame(context, snapshot, 0);
  const draw = calls.find((call) => call[0] === "drawImage");
  assert.equal(draw.length, 10, "a width fit must draw a cropped source rectangle");
  assert.ok(draw[3] > 0, "the crop must follow the cursor instead of always showing the page top");
  assert.equal(draw[4], image.width);
  assert.ok(draw[5] < image.height);
});

test("snapshot frame selection follows score timing, cursor page and count label", () => {
  const images = [{ width: 800, height: 300, name: "first" }, { width: 800, height: 300, name: "second" }];
  const snapshot = createExportSnapshot({
    width: 1920,
    height: 1080,
    meter: { display: "4/4", beatCount: 4, beatUnit: 4 },
    bpm: 120,
    durationSeconds: 10,
    notationImages: images,
    timeline: {
      durationSeconds: 10,
      frames: [
        { index: 0, pageIndex: 0, startSeconds: 0, endSeconds: 5 },
        { index: 1, pageIndex: 1, startSeconds: 5, endSeconds: 10 },
      ],
    },
    cursorEvents: [{ time: 5, pageIndex: 1, x: 12, top: 5, bottom: 15, pageWidth: 80 }],
  });
  assert.equal(pageIndexAtTime(snapshot, 4), 0);
  assert.equal(pageIndexAtTime(snapshot, 5), 1);
  assert.equal(cursorAtTime(snapshot, 4).pageIndex, 1);
  assert.equal(countLabelAtTime(snapshot, 0), "1");
  assert.equal(countLabelAtTime(snapshot, 0.5), "2");
  const { context, calls } = fakeContext();
  const frame = composeSnapshotFrame(context, snapshot, 5.1);
  assert.equal(frame.pageIndex, 1);
  assert.equal(frame.countLabel, "3");
  const drawn = calls.filter(([kind]) => kind === "drawImage");
  assert.equal(drawn.length, 1);
  assert.equal(drawn[0][1].name, "second");
});

test("snapshot frames draw the R2 drum body and its active highlight", () => {
  const bodyImage = { width: 1920, height: 1080, name: "body" };
  const highlightImage = { width: 1920, height: 1080, name: "44.png" };
  const snapshot = createExportSnapshot({
    width: 1920,
    height: 1080,
    durationSeconds: 2,
    notationImages: [{ width: 800, height: 300, name: "notation" }],
    drumKit: {
      brand: "msdrums",
      model: "ms1",
      ratio: "16x9",
      bodyImage,
      highlights: [{ midi: 44, hand: null, limb: "hand", name: "44.png", image: highlightImage }],
    },
    drumHits: [
      { type: "note-on", midiNote: 44, timeSeconds: 1, velocity: 1 },
      { type: "note-off", midiNote: 44, timeSeconds: 1.1, velocity: 0 },
    ],
  });
  assert.equal(snapshot.drumHits.length, 1);
  const { context, calls } = fakeContext();
  composeSnapshotFrame(context, snapshot, 1);
  const drawn = calls.filter(([kind]) => kind === "drawImage").map((call) => call[1].name);
  assert.deepEqual(drawn, ["body", "44.png", "notation"]);
});

test("score timeline uses event times and falls back to equal pages without events", () => {
  const pages = [{ sourceIds: ["a"] }, { sourceIds: ["b"] }, { sourceIds: ["c"] }];
  const timeline = createNotationVideoTimeline({
    pages,
    events: [
      { sourceId: "a", timeSeconds: 0 },
      { sourceId: "b", timeSeconds: 5 },
      { sourceId: "c", timeSeconds: 12 },
    ],
  }, { durationSeconds: 20 });
  assert.equal(timeline.timingSource, "score");
  assert.deepEqual(timeline.frames.map((frame) => frame.startSeconds), [0, 5, 12]);
  assert.equal(timeline.frames[2].endSeconds, 20);
  assert.equal(frameAtTime(timeline, 4.9).pageIndex, 0);
  assert.equal(frameAtTime(timeline, 5).pageIndex, 1);
  assert.equal(frameAtTime(timeline, 19).pageIndex, 2);

  const fallback = createNotationVideoTimeline({ pages }, { durationSeconds: 9 });
  assert.equal(fallback.timingSource, "equal-pages");
  assert.deepEqual(fallback.frames.map((frame) => frame.startSeconds), [0, 3, 6]);
});

test("supported MIME type prefers VP9, then VP8, then WebM, and can prefer MP4", () => {
  const recorder = (supported) => ({ isTypeSupported: (type) => supported.includes(type) });
  assert.equal(supportedVideoMimeType(recorder(["video/webm;codecs=vp9"])), "video/webm;codecs=vp9");
  assert.equal(supportedVideoMimeType(recorder(["video/webm;codecs=vp8"])), "video/webm;codecs=vp8");
  assert.equal(supportedVideoMimeType(recorder(["video/webm"])), "video/webm");
  assert.equal(supportedVideoMimeType(recorder([])), null);
  assert.equal(supportedVideoMimeType({}), "video/webm");
  assert.equal(supportedVideoMimeType(recorder(["video/mp4;codecs=avc1"]), "mp4"), "video/mp4;codecs=avc1");
  assert.equal(supportedVideoMimeType(recorder(["video/mp4"]), "mp4"), "video/mp4");
  assert.equal(supportedVideoMimeType(recorder(["video/webm;codecs=vp9"]), "mp4"), "video/webm;codecs=vp9", "MP4 preference falls back to WebM when the browser cannot record MP4");
});

test("encoder requires audio when the export mode says so", async () => {
  await assert.rejects(recordCanvasVideo({
    canvas: { captureStream: () => ({ addTrack() {} }) },
    durationSeconds: 1,
    drawAt: () => {},
    audioMode: "required",
    Recorder: class { static isTypeSupported() { return true; } },
  }), /AUDIO_TRACK_REQUIRED/);
});

test("encoder cleans up tracks, frame handles and recorder on abort", async () => {
  const stopped = [];
  const track = { stop: () => stopped.push("track") };
  const stream = { addTrack() {}, removeTrack() {}, getTracks: () => [track] };
  const controller = new AbortController();
  let canceled = 0;
  class FakeRecorder {
    static isTypeSupported() { return true; }
    start() {}
    stop() { this.onstop?.(); }
  }
  const promise = recordCanvasVideo({
    canvas: { captureStream: () => stream },
    durationSeconds: 60,
    drawAt: () => {},
    signal: controller.signal,
    cancelFrame: () => { canceled += 1; },
    requestFrame: () => 7,
    Recorder: FakeRecorder,
  });
  controller.abort();
  await assert.rejects(promise, (error) => error.name === "AbortError");
  assert.deepEqual(stopped, ["track"]);
  assert.equal(canceled, 1);
});

test("encoder reports recorder and draw failures instead of hanging", async () => {
  const stream = () => ({ addTrack() {}, removeTrack() {}, getTracks: () => [] });
  class ErrorRecorder {
    static isTypeSupported() { return true; }
    start() { this.onerror?.({ error: new Error("boom") }); }
    stop() { this.onstop?.(); }
  }
  await assert.rejects(recordCanvasVideo({
    canvas: { captureStream: stream },
    durationSeconds: 1,
    drawAt: () => {},
    Recorder: ErrorRecorder,
  }), /MEDIA_RECORDER_ERROR: boom/);
  await assert.rejects(recordCanvasVideo({
    canvas: { captureStream: stream },
    durationSeconds: 1,
    drawAt: () => { throw new Error("draw failed"); },
    Recorder: class { static isTypeSupported() { return true; } start() {} stop() { this.onstop?.(); } },
  }), /draw failed/);
});

test("encoder applies a quality preset and reports progress", async () => {
  let captured;
  const progress = [];
  class FakeRecorder {
    static isTypeSupported(type) { return type === "video/webm;codecs=vp9"; }
    constructor(stream, options) { captured = { stream, options }; }
    start() { this.ondataavailable?.({ data: new Blob(["frame"]) }); }
    stop() { this.onstop?.(); }
  }
  let clock = 0;
  const blob = await recordCanvasVideo({
    canvas: { captureStream: (fps) => ({ fps, addTrack() {}, getTracks: () => [] }) },
    durationSeconds: 2,
    drawAt: () => {},
    quality: "best",
    onProgress: (info) => progress.push(info.progress),
    Recorder: FakeRecorder,
    requestFrame: (callback) => { clock += 1000; queueMicrotask(callback); },
    now: () => clock,
  });
  assert.equal(captured.stream.fps, 60);
  assert.equal(captured.options.videoBitsPerSecond, 12_000_000);
  assert.equal(captured.options.audioBitsPerSecond, 192_000);
  assert.equal(blob.videoFrameRate, 60);
  assert.equal(blob.videoBitsPerSecond, 12_000_000);
  assert.deepEqual(progress, [0.5, 1]);
});

test("encoder honors an explicit MP4 preference", async () => {
  let captured;
  class FakeRecorder {
    static isTypeSupported(type) { return type === "video/mp4;codecs=avc1"; }
    constructor(stream, options) { captured = { stream, options }; }
    start() { this.ondataavailable?.({ data: new Blob(["frame"]) }); }
    stop() { this.onstop?.(); }
  }
  let clock = 0;
  const blob = await recordCanvasVideo({
    canvas: { captureStream: () => ({ addTrack() {}, getTracks: () => [] }) },
    durationSeconds: 1,
    drawAt: () => {},
    mimePreference: "mp4",
    Recorder: FakeRecorder,
    requestFrame: (callback) => { clock += 1000; queueMicrotask(callback); },
    now: () => clock,
  });
  assert.equal(captured.options.mimeType, "video/mp4;codecs=avc1");
  assert.equal(blob.videoMimeType, "video/mp4;codecs=avc1");
});

test("encoder reports the shared audio clock at start", async () => {
  let startInfo;
  class FakeRecorder {
    static isTypeSupported() { return true; }
    start() { this.ondataavailable?.({ data: new Blob(["frame"]) }); }
    stop() { this.onstop?.(); }
  }
  let clock = 0;
  const blob = await recordCanvasVideo({
    canvas: { captureStream: () => ({ addTrack() {}, getTracks: () => [] }) },
    durationSeconds: 1,
    drawAt: () => {},
    audioTrack: { kind: "audio" },
    audioContext: { currentTime: 3.25 },
    onStart: (info) => { startInfo = info; },
    Recorder: FakeRecorder,
    requestFrame: (callback) => { clock += 500; queueMicrotask(callback); },
    now: () => clock,
  });
  assert.equal(startInfo.audioContextTime, 3.25);
  assert.equal(startInfo.hasAudio, true);
  assert.equal(blob.videoMimeType, "video/webm;codecs=vp9");
  assert.equal(blob.hasAudio, true);
});

test("count-in holds the score at its first frame and restarts the count label", () => {
  const images = [{ width: 800, height: 300, name: "first" }, { width: 800, height: 300, name: "second" }];
  const snapshot = createExportSnapshot({
    width: 1920,
    height: 1080,
    meter: { display: "4/4", beatCount: 4, beatUnit: 4 },
    bpm: 120,
    durationSeconds: 4,
    countInSeconds: 2,
    notationImages: images,
    timeline: {
      durationSeconds: 2,
      frames: [
        { index: 0, pageIndex: 0, startSeconds: 0, endSeconds: 1 },
        { index: 1, pageIndex: 1, startSeconds: 1, endSeconds: 2 },
      ],
    },
    cursorEvents: [
      { time: 0, pageIndex: 0, x: 10, top: 5, bottom: 15, pageWidth: 80 },
      { time: 1, pageIndex: 1, x: 20, top: 5, bottom: 15, pageWidth: 80 },
    ],
  });
  const { context, calls } = fakeContext();
  assert.equal(composeSnapshotFrame(context, snapshot, 0).countLabel, "1");
  assert.equal(composeSnapshotFrame(context, snapshot, 1).countLabel, "3");
  const before = composeSnapshotFrame(context, snapshot, 1.9);
  assert.equal(before.pageIndex, 0);
  assert.equal(before.cursor.x, 10);
  const after = composeSnapshotFrame(context, snapshot, 2.1);
  assert.equal(after.pageIndex, 0);
  assert.equal(after.countLabel, "1");
  assert.equal(after.cursor.x, 10);
  const later = composeSnapshotFrame(context, snapshot, 3.1);
  assert.equal(later.pageIndex, 1);
  assert.equal(later.cursor.x, 20);
  assert.equal(later.countLabel, "3");
  assert.ok(calls.some(([kind, image]) => kind === "drawImage" && image?.name === "first"));
});
