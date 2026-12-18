import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const vlq = (value) => {
  const bytes = [value & 0x7f];
  let rest = value >> 7;
  while (rest > 0) { bytes.unshift((rest & 0x7f) | 0x80); rest >>= 7; }
  return bytes;
};
const meta = (type, data) => [0xff, type, ...vlq(data.length), ...data];
const chunk = (id, data) => [...Buffer.from(id, "ascii"), ...Buffer.from(new Uint8Array(4).map((_, index) => (data.length >>> (24 - index * 8)) & 0xff)), ...data];
const track = (events) => {
  const sorted = [...events].sort((left, right) => left.tick - right.tick);
  const data = [];
  let last = 0;
  for (const event of sorted) { data.push(...vlq(event.tick - last), ...event.bytes); last = event.tick; }
  data.push(0, 0xff, 0x2f, 0);
  return chunk("MTrk", data);
};
const text = (value) => [...Buffer.from(value, "utf8")];
const tempo = (microseconds) => [0xff, 0x51, 0x03, (microseconds >> 16) & 0xff, (microseconds >> 8) & 0xff, microseconds & 0xff];
const time = (numerator, denominator) => [0xff, 0x58, 0x04, numerator, Math.log2(denominator), 24, 8];
const on = (channel, note, velocity = 90) => [0x90 | channel, note, velocity];
const off = (channel, note) => [0x80 | channel, note, 0];

const conductor = [
  { tick: 0, bytes: meta(0x03, text("Conductor")) },
  { tick: 0, bytes: tempo(500000) },
  { tick: 0, bytes: time(4, 4) },
  { tick: 960, bytes: tempo(400000) },
  { tick: 1920, bytes: time(3, 4) },
];
const piano = [
  { tick: 0, bytes: meta(0x03, text("Piano")) },
  { tick: 0, bytes: [0xc0, 0] },
  { tick: 0, bytes: on(0, 60) },
  { tick: 0, bytes: on(0, 64, 75) },
  { tick: 240, bytes: on(0, 62, 70) },
  { tick: 480, bytes: off(0, 60) },
  { tick: 720, bytes: off(0, 62) },
  { tick: 480, bytes: on(0, 67) },
  { tick: 960, bytes: off(0, 64) },
  { tick: 960, bytes: off(0, 67) },
  { tick: 960, bytes: on(0, 72, 80) },
  { tick: 1440, bytes: off(0, 72) },
];
const drums = [
  { tick: 0, bytes: meta(0x03, text("Drums")) },
  { tick: 0, bytes: [0xc9, 0] },
  { tick: 0, bytes: on(9, 36, 110) },
  { tick: 120, bytes: off(9, 36) },
  { tick: 240, bytes: on(9, 38, 100) },
  { tick: 360, bytes: off(9, 38) },
  { tick: 480, bytes: on(9, 36, 110) },
  { tick: 600, bytes: off(9, 36) },
  { tick: 720, bytes: on(9, 42, 90) },
  { tick: 840, bytes: off(9, 42) },
  { tick: 960, bytes: on(9, 36, 110) },
  { tick: 1080, bytes: off(9, 36) },
  { tick: 1200, bytes: on(9, 38, 100) },
  { tick: 1320, bytes: off(9, 38) },
  { tick: 1440, bytes: on(9, 42, 90) },
  { tick: 1560, bytes: off(9, 42) },
];

const bytes = new Uint8Array([
  ...chunk("MThd", [0, 1, 0, 3, 0x01, 0xe0]),
  ...track(conductor),
  ...track(piano),
  ...track(drums),
]);
writeFileSync(fileURLToPath(new URL("./coverage.mid", import.meta.url)), bytes);
console.log(`wrote coverage.mid (${bytes.length} bytes)`);
