import assert from "node:assert/strict";
import test from "node:test";
import { composeSnapshotFrame, createExportSnapshot } from "../video-session.js";
import {
  connectThankYouAudio,
  loadThankYouClip,
  thankYouCandidates,
  thankYouUrl,
} from "../thank-you.js";

function fakeContext() {
  const calls = [];
  return {
    calls,
    fillRect: (...args) => calls.push(["fillRect", ...args]),
    drawImage: (...args) => calls.push(["drawImage", ...args]),
    fillText: () => {},
    measureText: (text) => ({ width: text.length * 10 }),
    beginPath: () => {}, closePath: () => {}, moveTo: () => {}, lineTo: () => {},
    quadraticCurveTo: () => {}, ellipse: () => {}, fill: () => {}, stroke: () => {},
    save: () => {}, restore: () => {},
  };
}

test("Thank You candidates cover every ratio and both colours", () => {
  for (const ratio of ["16:9", "1:1", "9:16"]) {
    const key = ratio.replace(":", "x");
    assert.equal(thankYouUrl({ ratio, color: "black" }), `https://pub-0b3068d26b824f80ad0e157d133e1f6c.r2.dev/thankvideo/drum/${key}/${key}%20Black.mp4`);
    assert.equal(thankYouUrl({ ratio, color: "white" }), `https://pub-0b3068d26b824f80ad0e157d133e1f6c.r2.dev/thankvideo/drum/${key}/${key}%20White.mp4`);
    assert.equal(thankYouCandidates({ ratio, color: "white" })[1].color, "black", "the other colour is the fallback");
  }
});

test("a loaded Thank You clip keeps its own duration and colour", async () => {
  class FakeVideo {
    constructor() {
      this.videoWidth = 1920;
      this.videoHeight = 1080;
      this.duration = 6;
      this.muted = false;
      this.currentTime = 0;
      this.volume = 1;
    }
    set src(value) {
      this._src = value;
      queueMicrotask(() => this.onloadedmetadata?.());
    }
    get src() { return this._src; }
    play() { return Promise.resolve(); }
    pause() {}
  }
  const clip = await loadThankYouClip({ ratio: "16:9", color: "white", VideoCtor: FakeVideo });
  assert.equal(clip.durationSeconds, 6);
  assert.equal(clip.color, "white");
  assert.equal(clip.ratio, "16x9");
  assert.match(clip.url, /16x9%20White\.mp4$/);
  assert.equal(clip.video.videoWidth, 1920);
});

test("a missing colour falls back to the other colour", async () => {
  let calls = 0;
  class FakeVideo {
    constructor() {
      this.videoWidth = 1080;
      this.videoHeight = 1080;
      this.duration = 4;
    }
    set src(value) {
      this._src = value;
      calls += 1;
      queueMicrotask(() => {
        if (calls === 1) this.onerror?.(new Error("missing"));
        else this.onloadedmetadata?.();
      });
    }
    get src() { return this._src; }
    play() { return Promise.resolve(); }
    pause() {}
  }
  const clip = await loadThankYouClip({ ratio: "1:1", color: "black", VideoCtor: FakeVideo });
  assert.equal(clip.color, "white");
  assert.match(clip.url, /1x1%20White\.mp4$/);
});

test("the snapshot holds the final music frame for the tail, then draws the clip", () => {
  const video = { videoWidth: 1920, videoHeight: 1080, name: "thank-you" };
  const snapshot = createExportSnapshot({
    width: 1920,
    height: 1080,
    durationSeconds: 10,
    countInSeconds: 2,
    musicDurationSeconds: 5,
    tailSeconds: 1,
    notationImages: [{ width: 800, height: 300, name: "notation" }],
    timeline: { durationSeconds: 5, frames: [{ index: 0, pageIndex: 0, startSeconds: 0, endSeconds: 5 }] },
    thankYou: { url: "https://example.test/16x9%20Black.mp4", color: "black", ratio: "16x9", durationSeconds: 2, video },
  });
  assert.equal(snapshot.tailSeconds, 1);
  assert.equal(snapshot.thankYou.durationSeconds, 2);

  const tailContext = fakeContext();
  const tailFrame = composeSnapshotFrame(tailContext, snapshot, 7.5);
  assert.equal(tailFrame.phase, "performance");
  assert.ok(tailContext.calls.some(([kind, image]) => kind === "drawImage" && image.name === "notation"));

  const endContext = fakeContext();
  const endFrame = composeSnapshotFrame(endContext, snapshot, 8);
  assert.equal(endFrame.phase, "thank-you");
  assert.equal(endFrame.cursor, null);
  assert.ok(endContext.calls.some(([kind, image]) => kind === "drawImage" && image.name === "thank-you"));
  assert.ok(!endContext.calls.some(([kind, image]) => kind === "drawImage" && image.name === "notation"));
});

test("Thank You audio is connected once per video element", () => {
  const video = {};
  const clip = { video };
  const sources = [];
  const context = {
    createMediaElementSource(element) {
      const source = { element, connect: (destination) => sources.push(destination), disconnect() {} };
      return source;
    },
  };
  const destination = {};
  const first = connectThankYouAudio(context, clip, destination);
  const second = connectThankYouAudio(context, clip, destination);
  assert.equal(first, second);
  assert.deepEqual(sources, [destination, destination]);
});
