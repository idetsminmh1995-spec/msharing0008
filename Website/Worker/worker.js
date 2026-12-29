/**
 * Drum-kit manifest Worker.
 *
 * Deploy with an R2 binding named DRUM_BUCKET. The bucket layout is:
 *
 *   drums/{brand}/{model}/{ratio}/Drum Bg.png
 *   drums/{brand}/{model}/{ratio}/38L.png
 *   drums/{brand}/{model}/{ratio}/38R.png
 *   drums/{brand}/{model}/{ratio}/36.png
 *
 * GET /api/drums/{brand}/{model}/{ratio}
 *   Returns the JSON manifest. The first request lists the photo prefix and
 *   writes drums/{brand}/{model}/{ratio}/manifest.json; later requests use the
 *   edge cache or that JSON and do not list the prefix again.
 *
 * GET /api/drums/{brand}/{model}/{ratio}/asset/{name}
 *   Streams one photo through the Worker so the browser never calls R2
 *   directly.
 *
 * ?refresh=1 bypasses the edge cache.
 */

const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, OPTIONS",
  "access-control-allow-headers": "content-type",
};

const PHOTO_EXTENSIONS = ["png", "jpg", "jpeg", "webp", "avif", "svg"];
const PHOTO_RE = new RegExp(`\\.(${PHOTO_EXTENSIONS.join("|")})$`, "i");
const SEGMENT_RE = /^[a-z0-9][a-z0-9._-]{0,63}$/i;
const RATIO_RE = /^\d{1,3}x\d{1,3}$/i;
const ASSET_RE = /^[a-z0-9][a-z0-9._ -]{0,127}\.(png|jpe?g|webp|avif|svg)$/i;
export function parsePhotoName(name) {
  const extension = PHOTO_RE.exec(name);
  if (!extension) return null;
  const base = name.slice(0, -extension[0].length);
  const bodyName = base.toLowerCase().replace(/[\s_-]+/g, "");
  if (bodyName === "bg" || bodyName === "drumbg") return { kind: "body", name };
  const match = /^(\d{1,3})(?:[\s_-]*([lr]))?$/i.exec(base);
  if (!match) return null;
  const midi = Number(match[1]);
  if (!Number.isInteger(midi) || midi < 0 || midi > 127) return null;
  const hand = match[2] ? match[2].toUpperCase() : null;
  return { kind: hand === null ? "foot" : "hand", midi, hand, name };
}

function assetPath(brand, model, ratio, name) {
  return `/api/drums/${encodeURIComponent(brand)}/${encodeURIComponent(model)}/${encodeURIComponent(ratio)}/asset/${encodeURIComponent(name)}`;
}

export function buildManifest({ brand, model, ratio, objects, generatedAt = new Date().toISOString() }) {
  const bodyPhotos = [];
  const highlights = [];
  for (const object of objects) {
    const name = object.key.split("/").pop();
    const photo = parsePhotoName(name);
    if (!photo) continue;
    if (photo.kind === "body") {
      bodyPhotos.push({ name: photo.name, key: object.key, url: assetPath(brand, model, ratio, photo.name) });
      continue;
    }
    highlights.push({
      midi: photo.midi,
      hand: photo.hand,
      limb: photo.kind,
      name: photo.name,
      key: object.key,
      url: assetPath(brand, model, ratio, photo.name),
    });
  }
  bodyPhotos.sort((a, b) => {
    const rank = (name) => (name.toLowerCase().includes("drum") ? 0 : 1);
    return rank(a.name) - rank(b.name) || a.name.localeCompare(b.name);
  });
  highlights.sort((a, b) => a.midi - b.midi || String(a.hand ?? "").localeCompare(String(b.hand ?? "")) || a.name.localeCompare(b.name));
  const diagnostics = [];
  if (bodyPhotos.length === 0) diagnostics.push("NO_BODY_PHOTO");
  if (highlights.length === 0) diagnostics.push("NO_HIGHLIGHT_PHOTOS");
  return {
    version: 1,
    brand,
    model,
    ratio,
    generatedAt,
    body: bodyPhotos[0] ?? null,
    highlights,
    diagnostics,
  };
}

function jsonResponse(value, status = 200, extra = {}) {
  return new Response(JSON.stringify(value, null, 2), {
    status,
    headers: { ...JSON_HEADERS, "cache-control": "public, max-age=300", ...extra },
  });
}

function errorResponse(code, message, status = 400, details = undefined) {
  return jsonResponse({ code, message, ...(details === undefined ? {} : { details }) }, status, {
    "cache-control": "no-store",
  });
}

function decodeSegment(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

function validateRoute(brand, model, ratio) {
  if (!brand || !model || !ratio) return "missing brand, model or ratio";
  if (!SEGMENT_RE.test(brand)) return "invalid brand";
  if (!SEGMENT_RE.test(model)) return "invalid model";
  if (!RATIO_RE.test(ratio)) return "invalid ratio";
  return null;
}

function manifestKey(brand, model, ratio) {
  return `drums/${brand}/${model}/${ratio}/manifest.json`;
}

function photoPrefix(brand, model, ratio) {
  return `drums/${brand}/${model}/${ratio}/`;
}

function cacheKey(request, brand, model, ratio) {
  const url = new URL(request.url);
  return new Request(`${url.origin}/__drum-kit-cache/${encodeURIComponent(brand)}/${encodeURIComponent(model)}/${encodeURIComponent(ratio)}.json`, { method: "GET" });
}

async function listPhotos(bucket, prefix) {
  const objects = [];
  let cursor;
  do {
    const page = await bucket.list({ prefix, cursor });
    objects.push(...(page.objects ?? []));
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return objects;
}

async function readStoredManifest(bucket, key) {
  const object = await bucket.get(key);
  if (!object) return null;
  try {
    return JSON.parse(await object.text());
  } catch {
    return null;
  }
}

async function cachePut(cache, key, response, ctx) {
  if (!cache) return;
  const put = cache.put(key, response.clone()).catch(() => undefined);
  if (ctx?.waitUntil) ctx.waitUntil(put);
  else await put;
}

async function manifestResponse(request, env, ctx, brand, model, ratio, refresh) {
  const bucket = env.DRUM_BUCKET ?? env.R2_BUCKET;
  if (!bucket) return errorResponse("R2_BINDING_MISSING", "Bind an R2 bucket as DRUM_BUCKET.", 500);
  const cache = typeof caches !== "undefined" ? caches.default : undefined;
  const key = cacheKey(request, brand, model, ratio);
  if (!refresh) {
    const cached = await cache?.match(key);
    if (cached) return cached;
    const stored = await readStoredManifest(bucket, manifestKey(brand, model, ratio));
    if (stored?.body) {
      const response = jsonResponse({ ...stored, source: "r2-manifest" });
      await cachePut(cache, key, response, ctx);
      return response;
    }
  }
  const objects = await listPhotos(bucket, photoPrefix(brand, model, ratio));
  const manifest = buildManifest({ brand, model, ratio, objects });
  if (!manifest.body) {
    return errorResponse("NO_BODY_PHOTO", `No Drum Bg photo under ${photoPrefix(brand, model, ratio)}.`, 404, manifest);
  }
  const stored = { ...manifest, source: "r2-list" };
  await bucket.put(manifestKey(brand, model, ratio), JSON.stringify(stored, null, 2), {
    httpMetadata: { contentType: "application/json; charset=utf-8" },
  });
  const response = jsonResponse(stored);
  await cachePut(cache, key, response, ctx);
  return response;
}

async function assetResponse(request, env, brand, model, ratio, name) {
  const bucket = env.DRUM_BUCKET ?? env.R2_BUCKET;
  if (!bucket) return errorResponse("R2_BINDING_MISSING", "Bind an R2 bucket as DRUM_BUCKET.", 500);
  if (!ASSET_RE.test(name) || name.includes("/") || name.includes("\\") || name.includes("..")) {
    return errorResponse("INVALID_ASSET_NAME", "The asset name is not a photo filename.", 400);
  }
  const object = await bucket.get(`${photoPrefix(brand, model, ratio)}${name}`);
  if (!object) return errorResponse("ASSET_NOT_FOUND", "The photo does not exist in this kit.", 404);
  const headers = new Headers({
    "access-control-allow-origin": "*",
    "cache-control": "public, max-age=86400",
  });
  if (object.httpMetadata?.contentType) headers.set("content-type", object.httpMetadata.contentType);
  else {
    const extension = PHOTO_RE.exec(name)?.[1]?.toLowerCase();
    headers.set("content-type", extension === "svg" ? "image/svg+xml" : extension === "jpg" || extension === "jpeg" ? "image/jpeg" : `image/${extension ?? "png"}`);
  }
  if (object.httpEtag) headers.set("etag", object.httpEtag);
  if (object.size !== undefined) headers.set("content-length", String(object.size));
  return new Response(request.method === "HEAD" ? null : object.body, { status: 200, headers });
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: JSON_HEADERS });
    if (request.method !== "GET" && request.method !== "HEAD") {
      return errorResponse("METHOD_NOT_ALLOWED", "Use GET.", 405);
    }
    const url = new URL(request.url);
    const segments = url.pathname.split("/").filter(Boolean).map(decodeSegment);
    if (segments[0] !== "api") {
      return errorResponse("NOT_FOUND", "Use /api/drums/...", 404);
    }
    if (segments[1] === "drums") {
      if (segments.length === 5) {
        const [, , brand, model, ratio] = segments;
        const invalid = validateRoute(brand, model, ratio);
        if (invalid) return errorResponse("INVALID_ROUTE", invalid, 400);
        return manifestResponse(request, env, ctx, brand, model, ratio, url.searchParams.get("refresh") === "1");
      }
      if (segments.length === 7 && segments[5] === "asset") {
        const [, , brand, model, ratio, , name] = segments;
        const invalid = validateRoute(brand, model, ratio);
        if (invalid) return errorResponse("INVALID_ROUTE", invalid, 400);
        if (!name) return errorResponse("INVALID_ASSET_NAME", "Missing asset name.", 400);
        return assetResponse(request, env, brand, model, ratio, name);
      }
      return errorResponse("NOT_FOUND", "Unknown drum-kit route.", 404);
    }
    return errorResponse("NOT_FOUND", "Use /api/drums/...", 404);
  },
};
