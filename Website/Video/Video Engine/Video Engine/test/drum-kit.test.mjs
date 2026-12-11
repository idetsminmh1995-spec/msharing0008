import assert from "node:assert/strict";
import test from "node:test";
import {
  activeDrumHighlights,
  catalogManifest,
  drumHighlightFor,
  loadDrumKit,
  normalizeDrumManifest,
  ratioKey,
} from "../drum-kit.js";
import { drumKitPlacement, drumKitPlacement as compositionPlacement } from "../video-composition.js";

test("the known 16x9 R2 kit catalog carries the body and three highlights", () => {
  const manifest = catalogManifest("msdrums", "ms1", "16:9");
  assert.equal(manifest.body.name, "Drum Bg.png");
  assert.deepEqual(manifest.highlights.map((highlight) => highlight.midi), [35, 36, 44]);
  assert.match(manifest.body.url, /drums\/msdrums\/ms1\/16x9\/Drum%20Bg\.png$/);
  assert.equal(ratioKey("9:16"), "9x16");
});

test("a manifest without a body is rejected instead of producing an empty kit", () => {
  assert.throws(() => normalizeDrumManifest({ highlights: [] }, "msdrums", "ms1", "16x9"), /DRUM_KIT_MANIFEST_INVALID/);
});

test("a highlight resolves by MIDI note and falls back to the foot image", () => {
  const kit = catalogManifest("msdrums", "ms1", "16x9");
  assert.equal(drumHighlightFor(kit, 44, null).name, "44.png");
  assert.equal(drumHighlightFor(kit, 35, "L").name, "35.png");
  assert.equal(drumHighlightFor(kit, 38, null), null);
});

test("active highlights follow the hit window and keep the strongest hit", () => {
  const kit = catalogManifest("msdrums", "ms1", "16x9");
  const active = activeDrumHighlights(kit, [
    { midiNote: 44, timeSeconds: 1, velocity: 0.4 },
    { midiNote: 44, timeSeconds: 1.05, velocity: 0.9 },
    { midiNote: 35, timeSeconds: 1.2, velocity: 0.7 },
    { midiNote: 36, timeSeconds: 2, velocity: 1 },
    { type: "note-off", midiNote: 44, timeSeconds: 1.15, velocity: 0 },
  ], 1.2);
  assert.deepEqual(active.map(({ highlight }) => highlight.name), ["44.png", "35.png"]);
  assert.ok(active.every(({ intensity }) => intensity > 0 && intensity <= 1));
});

test("the body is anchored to the bottom and keeps its aspect ratio", () => {
  const placement = drumKitPlacement(1920, 1080, 1920, 1080);
  assert.deepEqual(placement, { x: 0, y: 0, width: 1920, height: 1080, scale: 1, inkTop: 525 });
  const square = drumKitPlacement(1080, 1080, 1920, 1080);
  assert.equal(square.width, 1080);
  assert.equal(square.height, 607.5);
  assert.equal(square.y, 472.5);
  assert.deepEqual(compositionPlacement(1920, 1080, 1920, 1080), placement);
});

test("loadDrumKit falls back to the catalog when no manifest is served", async () => {
  class FakeImage {
    set src(value) {
      this._src = value;
      this.width = 1920;
      this.height = 1080;
      queueMicrotask(() => this.onload?.());
    }
    get src() { return this._src; }
  }
  const kit = await loadDrumKit({
    brand: "msdrums",
    model: "ms1",
    ratio: "16:9",
    fetchImpl: async () => ({ ok: false, status: 404 }),
    ImageCtor: FakeImage,
  });
  assert.equal(kit.body.name, "Drum Bg.png");
  assert.equal(kit.bodyImage.width, 1920);
  assert.deepEqual(kit.highlights.map((highlight) => highlight.name), ["35.png", "36.png", "44.png"]);
  assert.ok(kit.diagnostics.includes("DRUM_KIT_MANIFEST_FALLBACK"));
});
