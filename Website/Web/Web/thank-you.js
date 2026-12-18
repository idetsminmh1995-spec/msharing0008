export const THANK_YOU_R2_BASE = "https://pub-0b3068d26b824f80ad0e157d133e1f6c.r2.dev";

const RATIO_KEYS = {
  "16:9": "16x9",
  "1:1": "1x1",
  "9:16": "9x16",
};

const COLOR_LABELS = {
  black: "Black",
  white: "White",
};

export function thankYouRatioKey(ratio) {
  return RATIO_KEYS[ratio] ?? String(ratio ?? "16:9").replace(":", "x");
}

export function thankYouColorLabel(color) {
  return COLOR_LABELS[String(color ?? "black").toLowerCase()] ?? COLOR_LABELS.black;
}

/**
 * One clip per ratio and colour under `thankvideo/drum/{ratio}/`.
 * The other colour is the fallback so an upload gap costs the colour rather
 * than the whole ending.
 */
export function thankYouCandidates({ ratio = "16:9", color = "black", baseUrl = THANK_YOU_R2_BASE } = {}) {
  const key = thankYouRatioKey(ratio);
  const label = thankYouColorLabel(color);
  const other = label === COLOR_LABELS.white ? COLOR_LABELS.black : COLOR_LABELS.white;
  const base = String(baseUrl).replace(/\/+$/, "");
  return [label, other].map((candidate) => ({
    color: candidate.toLowerCase(),
    url: `${base}/thankvideo/drum/${key}/${encodeURIComponent(`${key} ${candidate}`)}.mp4`,
  }));
}

export function thankYouUrl(options = {}) {
  return thankYouCandidates(options)[0].url;
}

function primeVideoFrame(video) {
  if (typeof video.addEventListener !== "function" || typeof video.play !== "function") return Promise.resolve();
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      video.removeEventListener?.("loadeddata", finish);
      try { video.pause(); } catch { /* The element may already be paused. */ }
      video.currentTime = 0;
      resolve();
    };
    video.addEventListener("loadeddata", finish, { once: true });
    try {
      const played = video.play();
      if (played && typeof played.then === "function") played.then(finish, finish);
    } catch {
      finish();
    }
    setTimeout(finish, 750);
  });
}

function loadVideoElement(url, VideoCtor, crossOrigin) {
  return new Promise((resolve, reject) => {
    const video = VideoCtor ? new VideoCtor() : globalThis.document?.createElement?.("video");
    if (!video) {
      reject(new Error("THANK_YOU_VIDEO_UNAVAILABLE"));
      return;
    }
    video.crossOrigin = crossOrigin;
    video.preload = "auto";
    video.playsInline = true;
    video.muted = true;
    let settled = false;
    const finish = (callback, value) => {
      if (settled) return;
      settled = true;
      video.onloadedmetadata = null;
      video.onerror = null;
      callback(value);
    };
    video.onloadedmetadata = () => finish(resolve, video);
    video.onerror = () => finish(reject, new Error(`THANK_YOU_VIDEO_FAILED: ${url}`));
    video.src = url;
  });
}

/**
 * Load the R2 Thank You clip for the export ratio and colour. The clip's own
 * duration is the authority for the ending length; a clip with no readable
 * duration is rejected rather than appended as an empty tail.
 */
export async function loadThankYouClip({
  ratio = "16:9",
  color = "black",
  baseUrl = THANK_YOU_R2_BASE,
  VideoCtor = null,
  crossOrigin = "anonymous",
} = {}) {
  if (!VideoCtor && !globalThis.document?.createElement) throw new Error("THANK_YOU_VIDEO_UNAVAILABLE");
  const candidates = thankYouCandidates({ ratio, color, baseUrl });
  const diagnostics = [];
  for (const candidate of candidates) {
    try {
      const video = await loadVideoElement(candidate.url, VideoCtor, crossOrigin);
      const durationSeconds = Number(video.duration);
      if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
        diagnostics.push(`THANK_YOU_DURATION_MISSING: ${candidate.url}`);
        continue;
      }
      await primeVideoFrame(video);
      return {
        url: candidate.url,
        color: candidate.color,
        ratio: thankYouRatioKey(ratio),
        durationSeconds,
        width: Number(video.videoWidth) || 0,
        height: Number(video.videoHeight) || 0,
        video,
        diagnostics,
      };
    } catch (error) {
      diagnostics.push(error instanceof Error ? error.message : String(error));
    }
  }
  const error = new Error(`THANK_YOU_UNAVAILABLE: ${candidates.map((candidate) => candidate.url).join(", ")}`);
  error.diagnostics = diagnostics;
  throw error;
}

export function drawThankYouFrame(context, clip, { width, height }) {
  const video = clip?.video;
  if (!video || !(video.videoWidth > 0) || !(video.videoHeight > 0)) {
    throw new Error("THANK_YOU_FRAME_UNAVAILABLE");
  }
  const scale = Math.max(width / video.videoWidth, height / video.videoHeight);
  const drawWidth = video.videoWidth * scale;
  const drawHeight = video.videoHeight * scale;
  context.drawImage(video, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
}

/**
 * Route the clip's audio through the same destination as the score. A
 * MediaElementSource can only be created once per element, so the source is
 * cached on the clip.
 */
const audioSources = new WeakMap();

export function connectThankYouAudio(context, clip, destination) {
  if (!clip?.video || !context?.createMediaElementSource) return null;
  let source = audioSources.get(clip.video);
  if (!source) {
    source = context.createMediaElementSource(clip.video);
    audioSources.set(clip.video, source);
  }
  if (destination) {
    try { source.disconnect(); } catch { /* Not connected yet. */ }
    source.connect(destination);
  }
  return source;
}

export function startThankYouClip(clip, { context, startTime, now = () => context?.currentTime ?? 0 } = {}) {
  if (!clip?.video) throw new Error("THANK_YOU_VIDEO_UNAVAILABLE");
  const delayMs = Math.max(0, (Number(startTime) - Number(now())) * 1000);
  clip.video.currentTime = 0;
  clip.video.muted = false;
  clip.video.volume = 1;
  const timer = setTimeout(() => {
    const played = clip.video.play();
    if (played && typeof played.catch === "function") {
      played.catch(() => { /* The export still contains the frames. */ });
    }
  }, delayMs);
  return {
    cancel() {
      clearTimeout(timer);
      try { clip.video.pause(); } catch { /* The element may already be paused. */ }
      clip.video.currentTime = 0;
    },
  };
}
