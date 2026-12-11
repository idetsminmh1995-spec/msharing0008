export const R2_PUBLIC_BASE = "https://pub-0b3068d26b824f80ad0e157d133e1f6c.r2.dev";

const RATIO_KEYS = {
  "16:9": "16x9",
  "1:1": "1x1",
  "9:16": "9x16",
};

const CATALOG = {
  "msdrums/ms1/16x9": {
    body: "Drum Bg.png",
    highlights: [
      { midi: 35, hand: null, limb: "foot", name: "35.png" },
      { midi: 36, hand: null, limb: "foot", name: "36.png" },
      { midi: 44, hand: null, limb: "hand", name: "44.png" },
    ],
  },
};

export const DRUM_KIT_INK_TOP_RATIO = 525 / 1080;

export function ratioKey(ratio) {
  return RATIO_KEYS[ratio] ?? String(ratio ?? "16:9").replace(":", "x");
}

export function catalogManifest(brand, model, ratio) {
  const entry = CATALOG[`${brand}/${model}/${ratioKey(ratio)}`];
  if (!entry) return null;
  const prefix = `${R2_PUBLIC_BASE}/drums/${brand}/${model}/${ratioKey(ratio)}/`;
  return {
    version: 1,
    brand,
    model,
    ratio: ratioKey(ratio),
    source: "catalog",
    body: { name: entry.body, url: `${prefix}${encodeURIComponent(entry.body)}` },
    highlights: entry.highlights.map((highlight) => ({
      ...highlight,
      url: `${prefix}${encodeURIComponent(highlight.name)}`,
    })),
    diagnostics: [],
  };
}

export function normalizeDrumManifest(manifest, brand, model, ratio) {
  if (!manifest || typeof manifest !== "object" || !manifest.body?.name) {
    throw new Error("DRUM_KIT_MANIFEST_INVALID: the manifest has no body photo");
  }
  const prefix = `${R2_PUBLIC_BASE}/drums/${brand}/${model}/${manifest.ratio ?? ratioKey(ratio)}/`;
  const bodyName = String(manifest.body.name);
  const bodyUrl = typeof manifest.body.url === "string" && manifest.body.url
    ? manifest.body.url
    : `${prefix}${encodeURIComponent(bodyName)}`;
  const highlights = Array.isArray(manifest.highlights)
    ? manifest.highlights
      .filter((highlight) => highlight && Number.isFinite(Number(highlight.midi)) && typeof highlight.name === "string")
      .map((highlight) => ({
        midi: Number(highlight.midi),
        hand: highlight.hand === "L" || highlight.hand === "R" ? highlight.hand : null,
        limb: highlight.limb === "foot" ? "foot" : "hand",
        name: String(highlight.name),
        url: typeof highlight.url === "string" && highlight.url
          ? highlight.url
          : `${prefix}${encodeURIComponent(highlight.name)}`,
      }))
    : [];
  return {
    version: 1,
    brand,
    model,
    ratio: manifest.ratio ?? ratioKey(ratio),
    source: manifest.source ?? "manifest",
    body: { name: bodyName, url: bodyUrl },
    highlights,
    diagnostics: Array.isArray(manifest.diagnostics) ? [...manifest.diagnostics] : [],
  };
}

function resolveUrl(url, apiBase) {
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith("/")) return `${String(apiBase ?? "").replace(/\/+$/, "")}${url}`;
  return url;
}

async function readManifest(url, fetchImpl) {
  const response = await fetchImpl(url, { headers: { accept: "application/json" } });
  if (!response.ok) throw new Error(`DRUM_KIT_MANIFEST_HTTP_${response.status}`);
  return response.json();
}

function loadImage(url, ImageCtor) {
  return new Promise((resolve, reject) => {
    const image = new ImageCtor();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`DRUM_KIT_IMAGE_FAILED: ${url}`));
    image.src = url;
  });
}

export function drumHighlightFor(kit, midi, hand) {
  const candidates = (kit?.highlights ?? []).filter((highlight) => highlight.midi === Number(midi));
  if (candidates.length === 0) return null;
  return candidates.find((highlight) => hand && highlight.hand === hand)
    ?? candidates.find((highlight) => highlight.hand === null)
    ?? candidates[0];
}

export function activeDrumHighlights(kit, hits, timeSeconds, windowSeconds = 0.28) {
  if (!kit || !Array.isArray(hits) || !Number.isFinite(timeSeconds)) return [];
  const byName = new Map();
  for (const hit of hits) {
    if (hit?.type && hit.type !== "note-on") continue;
    const midi = Number(hit?.midiNote ?? hit?.noteNumber);
    const time = Number(hit?.timeSeconds);
    if (!Number.isFinite(midi) || !Number.isFinite(time)) continue;
    const age = timeSeconds - time;
    if (age < 0 || age >= windowSeconds) continue;
    const highlight = drumHighlightFor(kit, midi, hit?.hand);
    if (!highlight) continue;
    const intensity = Math.max(0, Math.min(1, (1 - age / windowSeconds) * (Number(hit.velocity) || 0.8)));
    const current = byName.get(highlight.name);
    if (!current || intensity > current.intensity) byName.set(highlight.name, { highlight, intensity });
  }
  return [...byName.values()];
}

export async function loadDrumKit({
  brand = "msdrums",
  model = "ms1",
  ratio = "16:9",
  baseUrl = R2_PUBLIC_BASE,
  apiBase = "",
  fetchImpl = (...args) => fetch(...args),
  ImageCtor = globalThis.Image,
} = {}) {
  if (typeof ImageCtor !== "function") throw new Error("DRUM_KIT_IMAGE_UNAVAILABLE");
  const requestedRatio = ratioKey(ratio);
  const manifestUrl = `${String(baseUrl).replace(/\/+$/, "")}/drums/${brand}/${model}/${requestedRatio}/manifest.json`;
  const apiUrl = `${String(apiBase ?? "").replace(/\/+$/, "")}/api/drums/${encodeURIComponent(brand)}/${encodeURIComponent(model)}/${encodeURIComponent(requestedRatio)}`;
  let manifest = null;
  const diagnostics = [];
  for (const url of [apiUrl, manifestUrl]) {
    if (!url) continue;
    try {
      manifest = normalizeDrumManifest(await readManifest(url, fetchImpl), brand, model, requestedRatio);
      break;
    } catch (error) {
      diagnostics.push(error instanceof Error ? error.message : String(error));
    }
  }
  if (!manifest) {
    manifest = catalogManifest(brand, model, requestedRatio)
      ?? catalogManifest(brand, model, "16:9");
    if (manifest) diagnostics.push("DRUM_KIT_MANIFEST_FALLBACK");
  }
  if (!manifest) throw new Error(`DRUM_KIT_MANIFEST_UNAVAILABLE: ${brand}/${model}/${requestedRatio}`);

  const bodyUrl = resolveUrl(manifest.body.url, apiBase);
  const bodyImage = await loadImage(bodyUrl, ImageCtor);
  const highlights = [];
  for (const highlight of manifest.highlights) {
    try {
      const image = await loadImage(resolveUrl(highlight.url, apiBase), ImageCtor);
      highlights.push({ ...highlight, image });
    } catch (error) {
      diagnostics.push(error instanceof Error ? error.message : String(error));
    }
  }
  return {
    ...manifest,
    bodyImage,
    highlights,
    requestedRatio,
    diagnostics,
  };
}
