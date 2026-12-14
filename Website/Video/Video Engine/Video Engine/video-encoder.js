const WEBM_MIME_CANDIDATES = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
const MP4_MIME_CANDIDATES = ["video/mp4;codecs=avc1", "video/mp4"];
const MIME_CANDIDATES = {
  auto: [...WEBM_MIME_CANDIDATES, ...MP4_MIME_CANDIDATES],
  webm: WEBM_MIME_CANDIDATES,
  mp4: [...MP4_MIME_CANDIDATES, ...WEBM_MIME_CANDIDATES],
};

export const VIDEO_QUALITY_PRESETS = Object.freeze({
  best: Object.freeze({ label: "1080p60 · 12 Mbps", frameRate: 60, bitsPerSecond: 12_000_000, audioBitsPerSecond: 192_000 }),
  high: Object.freeze({ label: "1080p30 · 8 Mbps", frameRate: 30, bitsPerSecond: 8_000_000, audioBitsPerSecond: 160_000 }),
  light: Object.freeze({ label: "1080p30 · 4 Mbps", frameRate: 30, bitsPerSecond: 4_000_000, audioBitsPerSecond: 128_000 }),
});

export function supportedVideoMimeType(Recorder = globalThis.MediaRecorder, preference = "auto") {
  if (!Recorder) return null;
  if (typeof Recorder.isTypeSupported !== "function") return "video/webm";
  const candidates = MIME_CANDIDATES[preference] ?? MIME_CANDIDATES.auto;
  return candidates.find((mimeType) => Recorder.isTypeSupported(mimeType)) ?? null;
}

function stopTracks(tracks) {
  for (const track of tracks) {
    try { track?.stop?.(); } catch { /* A track may already be ended. */ }
  }
}

function abortError() {
  const error = new Error("VIDEO_EXPORT_ABORTED");
  error.name = "AbortError";
  return error;
}

function recorderError(event) {
  const detail = event?.error?.message ?? event?.error ?? "MediaRecorder failed";
  const error = new Error(`MEDIA_RECORDER_ERROR: ${detail}`);
  error.name = "MediaRecorderError";
  return error;
}

export async function recordCanvasVideo(options) {
  const {
    canvas,
    durationSeconds,
    drawAt,
    audioTrack = null,
    audioMode = "optional",
    audioContext = null,
    quality = "high",
    mimePreference = "auto",
    frameRate,
    bitsPerSecond,
    audioBitsPerSecond,
    stopTimeoutMs = 5_000,
    onStart,
    onProgress,
    signal,
    Recorder = globalThis.MediaRecorder,
    requestFrame = globalThis.requestAnimationFrame,
    cancelFrame = globalThis.cancelAnimationFrame,
    now = () => performance.now(),
  } = options ?? {};
  const preset = VIDEO_QUALITY_PRESETS[quality] ?? VIDEO_QUALITY_PRESETS.high;
  const fps = Number.isFinite(Number(frameRate)) && Number(frameRate) > 0 ? Number(frameRate) : preset.frameRate;
  const videoBits = Number.isFinite(Number(bitsPerSecond)) && Number(bitsPerSecond) > 0 ? Number(bitsPerSecond) : preset.bitsPerSecond;
  const audioBits = Number.isFinite(Number(audioBitsPerSecond)) && Number(audioBitsPerSecond) > 0 ? Number(audioBitsPerSecond) : preset.audioBitsPerSecond;
  const mimeType = supportedVideoMimeType(Recorder, mimePreference);
  if (!mimeType) throw new Error("MEDIA_RECORDER_UNAVAILABLE");
  if (!(durationSeconds > 0)) throw new Error("INVALID_VIDEO_DURATION");
  if (typeof drawAt !== "function") throw new Error("INVALID_DRAW_CALLBACK");
  if (audioMode === "required" && !audioTrack) throw new Error("AUDIO_TRACK_REQUIRED");
  if (signal?.aborted) throw abortError();

  const stream = canvas.captureStream(fps);
  const engineTracks = typeof stream.getTracks === "function" ? [...stream.getTracks()] : [];
  if (audioTrack) stream.addTrack(audioTrack);
  let recorder;
  try {
    recorder = new Recorder(stream, { mimeType, videoBitsPerSecond: videoBits, audioBitsPerSecond: audioBits });
  } catch (error) {
    stopTracks(engineTracks);
    const wrapped = new Error(`MEDIA_RECORDER_CONSTRUCTOR_FAILED: ${error?.message ?? String(error)}`);
    wrapped.name = "MediaRecorderError";
    throw wrapped;
  }

  const chunks = [];
  let frameHandle = null;
  let recorderStopped = false;
  let stopTimer = null;
  let settled = false;
  let onAbort;

  const cleanup = () => {
    if (stopTimer !== null) {
      clearTimeout(stopTimer);
      stopTimer = null;
    }
    if (frameHandle !== null) {
      try { cancelFrame?.(frameHandle); } catch { /* Cancellation is best effort. */ }
      frameHandle = null;
    }
    if (onAbort) signal?.removeEventListener?.("abort", onAbort);
    if (!recorderStopped) {
      recorderStopped = true;
      try { recorder.stop(); } catch { /* An inactive recorder needs no stop. */ }
    }
    stopTracks(engineTracks);
    if (audioTrack && typeof stream.removeTrack === "function") {
      try { stream.removeTrack(audioTrack); } catch { /* The host owns this track. */ }
    }
  };

  return new Promise((resolve, reject) => {
    const fail = (error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(error);
    };
    const finish = () => {
      if (settled) return;
      settled = true;
      cleanup();
      const blob = new Blob(chunks, { type: mimeType });
      blob.videoMimeType = mimeType;
      blob.videoFrameRate = fps;
      blob.videoBitsPerSecond = videoBits;
      blob.hasAudio = Boolean(audioTrack);
      resolve(blob);
    };

    recorder.ondataavailable = (event) => {
      if (event?.data?.size > 0) chunks.push(event.data);
    };
    recorder.onerror = (event) => fail(recorderError(event));
    recorder.onstop = finish;
    onAbort = () => fail(abortError());
    signal?.addEventListener?.("abort", onAbort, { once: true });

    const started = now();
    try {
      drawAt(0);
      recorder.start(250);
      onStart?.({
        startedAt: started,
        audioContextTime: Number.isFinite(audioContext?.currentTime) ? audioContext.currentTime : null,
        mimeType,
        durationSeconds,
        frameRate: fps,
        bitsPerSecond: videoBits,
        hasAudio: Boolean(audioTrack),
      });
    } catch (error) {
      fail(error);
      return;
    }

    const drawNext = () => {
      frameHandle = null;
      if (settled) return;
      try {
        const elapsed = (now() - started) / 1000;
        drawAt(Math.min(elapsed, durationSeconds));
        try {
          onProgress?.({ elapsedSeconds: Math.min(elapsed, durationSeconds), durationSeconds, progress: Math.min(1, elapsed / durationSeconds) });
        } catch { /* A progress listener must not stop the recording. */ }
        if (elapsed < durationSeconds) {
          frameHandle = requestFrame(drawNext);
        } else {
          recorderStopped = true;
          stopTimer = setTimeout(() => fail(new Error("MEDIA_RECORDER_STOP_TIMEOUT")), stopTimeoutMs);
          recorder.stop();
        }
      } catch (error) {
        fail(error);
      }
    };

    try {
      frameHandle = requestFrame(drawNext);
    } catch (error) {
      fail(error);
    }
  });
}
