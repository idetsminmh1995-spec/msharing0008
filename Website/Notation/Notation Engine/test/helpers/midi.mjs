function vlq(value) {
  const bytes = [value & 0x7f];
  value >>>= 7;
  while (value > 0) {
    bytes.unshift((value & 0x7f) | 0x80);
    value >>>= 7;
  }
  return bytes;
}

function textBytes(text) {
  return [...new TextEncoder().encode(text)];
}

function meta(type, data) {
  return [0xff, type, ...vlq(data.length), ...data];
}

export function event(delta, bytes) {
  return { delta, bytes };
}

export function trackName(delta, text) {
  return event(delta, meta(0x03, textBytes(text)));
}

export function tempo(delta, microsecondsPerQuarter) {
  return event(delta, meta(0x51, [(microsecondsPerQuarter >> 16) & 0xff, (microsecondsPerQuarter >> 8) & 0xff, microsecondsPerQuarter & 0xff]));
}

export function timeSignature(delta, numerator, denominatorPower, clocksPerClick = 24, thirtySeconds = 8) {
  return event(delta, meta(0x58, [numerator, denominatorPower, clocksPerClick, thirtySeconds]));
}

export function keySignature(delta, sharpsFlats, minor = 0) {
  return event(delta, meta(0x59, [sharpsFlats & 0xff, minor & 0xff]));
}

export function marker(delta, text) {
  return event(delta, meta(0x06, textBytes(text)));
}

export function program(delta, channel, programNumber) {
  return event(delta, [0xc0 | channel, programNumber]);
}

export function controller(delta, channel, controllerNumber, value) {
  return event(delta, [0xb0 | channel, controllerNumber, value]);
}

export function noteOn(delta, channel, pitch, velocity = 100) {
  return event(delta, [0x90 | channel, pitch, velocity]);
}

export function noteOff(delta, channel, pitch, velocity = 0) {
  return event(delta, [0x80 | channel, pitch, velocity]);
}

export function endTrack(delta = 0) {
  return event(delta, meta(0x2f, []));
}

export function track(events) {
  const bytes = [];
  for (const item of events) bytes.push(...vlq(item.delta), ...item.bytes);
  return bytes;
}

export function midiFile(format, tracks, division = 480) {
  const header = [
    0x4d, 0x54, 0x68, 0x64,
    0x00, 0x00, 0x00, 0x06,
    (format >> 8) & 0xff, format & 0xff,
    (tracks.length >> 8) & 0xff, tracks.length & 0xff,
    (division >> 8) & 0xff, division & 0xff,
  ];
  const chunks = [];
  for (const bytes of tracks) {
    const length = bytes.length;
    chunks.push(0x4d, 0x54, 0x72, 0x6b, (length >>> 24) & 0xff, (length >>> 16) & 0xff, (length >>> 8) & 0xff, length & 0xff, ...bytes);
  }
  return new Uint8Array([...header, ...chunks]);
}
