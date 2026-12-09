export function supportedVideoMimeType(Recorder = globalThis.MediaRecorder) {
  if (!Recorder) return null;
  return Recorder.isTypeSupported?.("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm";
}

export async function recordCanvasVideo(options) {
  const {
    canvas,
    durationSeconds,
    drawAt,
    audioTrack = null,
    frameRate = 30,
    bitsPerSecond = 6_000_000,
    onStart,
    Recorder = globalThis.MediaRecorder,
    requestFrame = globalThis.requestAnimationFrame,
    now = () => performance.now(),
  } = options;
  const mimeType = supportedVideoMimeType(Recorder);
  if (!mimeType) throw new Error("MEDIA_RECORDER_UNAVAILABLE");
  if (!(durationSeconds > 0)) throw new Error("INVALID_VIDEO_DURATION");

  const stream = canvas.captureStream(frameRate);
  if (audioTrack) stream.addTrack(audioTrack);
  const recorder = new Recorder(stream, { mimeType, videoBitsPerSecond: bitsPerSecond });
  const chunks = [];
  recorder.ondataavailable = (event) => { if (event.data.size > 0) chunks.push(event.data); };
  const stopped = new Promise((resolve) => { recorder.onstop = resolve; });

  drawAt(0);
  recorder.start(250);
  onStart?.();
  const started = now();
  await new Promise((resolve) => {
    const drawNext = () => {
      const elapsed = (now() - started) / 1000;
      drawAt(Math.min(elapsed, durationSeconds));
      if (elapsed < durationSeconds) requestFrame(drawNext);
      else resolve();
    };
    requestFrame(drawNext);
  });
  recorder.stop();
  await stopped;
  return new Blob(chunks, { type: mimeType });
}
