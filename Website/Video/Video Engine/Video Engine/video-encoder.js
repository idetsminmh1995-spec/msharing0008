const MIME_CANDIDATES = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];

export function supportedVideoMimeType(Recorder = globalThis.MediaRecorder) {
  if (!Recorder) return null;
  if (typeof Recorder.isTypeSupported !== "function") return "video/webm";
  return MIME_CANDIDATES.find((mimeType) => Recorder.isTypeSupported(mimeType)) ?? null;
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
    frameRate = 30,
    bitsPerSecond = 6_000_000,
    stopTimeoutMs = 5_000,
    onStart,
    signal,
    Recorder = globalThis.MediaRecorder,
    requestFrame = globalThis.requestAnimationFrame,
    cancelFrame = globalThis.cancelAnimationFrame,
    now = () => performance.now(),
  } = options ?? {};
  const mimeType = supportedVideoMimeType(Recorder);
  if (!mimeType) throw new Error("MEDIA_RECORDER_UNAVAILABLE");
  if (!(durationSeconds > 0)) throw new Error("INVALID_VIDEO_DURATION");
  if (typeof drawAt !== "function") throw new Error("INVALID_DRAW_CALLBACK");
  if (audioMode === "required" && !audioTrack) throw new Error("AUDIO_TRACK_REQUIRED");
  if (signal?.aborted) throw abortError();

  const stream = canvas.captureStream(frameRate);
  const engineTracks = typeof stream.getTracks === "function" ? [...stream.getTracks()] : [];
  if (audioTrack) stream.addTrack(audioTrack);
  let recorder;
  try {
    recorder = new Recorder(stream, { mimeType, videoBitsPerSecond: bitsPerSecond });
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
