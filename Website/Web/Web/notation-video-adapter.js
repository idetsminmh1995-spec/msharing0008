const DEFAULT_WIDTH = 640;
const DEFAULT_HEIGHT = 480;

function numeric(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function attributes(source) {
  const result = {};
  for (const match of source.matchAll(/([A-Za-z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    result[match[1]] = match[2] ?? match[3] ?? "";
  }
  return result;
}

function color(value, fallback = [0, 0, 0, 255]) {
  if (value === undefined || value === "none") return fallback;
  if (value === "currentColor") return [0, 0, 0, 255];
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);
  if (hex !== null) {
    const raw = hex[1].length === 3 ? hex[1].split("").map((part) => part + part).join("") : hex[1];
    return [parseInt(raw.slice(0, 2), 16), parseInt(raw.slice(2, 4), 16), parseInt(raw.slice(4, 6), 16), 255];
  }
  return fallback;
}

function multiply(left, right) {
  return [
    left[0] * right[0] + left[2] * right[1],
    left[1] * right[0] + left[3] * right[1],
    left[0] * right[2] + left[2] * right[3],
    left[1] * right[2] + left[3] * right[3],
    left[0] * right[4] + left[2] * right[5] + left[4],
    left[1] * right[4] + left[3] * right[5] + left[5],
  ];
}

function transformOf(source) {
  let matrix = [1, 0, 0, 1, 0, 0];
  for (const match of source.matchAll(/(translate|scale|matrix)\s*\(([^)]*)\)/g)) {
    const values = match[2].split(/[\s,]+/).map(Number).filter(Number.isFinite);
    if (match[1] === "translate") matrix = multiply(matrix, [1, 0, 0, 1, values[0] ?? 0, values[1] ?? 0]);
    else if (match[1] === "scale") matrix = multiply(matrix, [values[0] ?? 1, 0, 0, values[1] ?? values[0] ?? 1, 0, 0]);
    else if (match[1] === "matrix" && values.length >= 6) matrix = multiply(matrix, values.slice(0, 6));
  }
  return matrix;
}

function point(matrix, x, y) {
  return [matrix[0] * x + matrix[2] * y + matrix[4], matrix[1] * x + matrix[3] * y + matrix[5]];
}

function pathCommands(source) {
  const tokens = source.match(/[A-Za-z]|[-+]?(?:\d*\.?\d+)(?:e[-+]?\d+)?/gi) ?? [];
  const commands = [];
  let index = 0;
  let command = "";
  while (index < tokens.length) {
    if (/^[A-Za-z]$/.test(tokens[index])) command = tokens[index++];
    if (command === "") break;
    const relative = command === command.toLowerCase();
    const type = command.toUpperCase();
    const take = (count) => tokens.slice(index, index + count).map(Number);
    if (type === "M" || type === "L" || type === "T") {
      const values = take(2); index += 2;
      commands.push({ type, values, relative });
      if (type === "M") command = relative ? "l" : "L";
    } else if (type === "H" || type === "V") {
      const values = take(1); index += 1;
      commands.push({ type, values, relative });
    } else if (type === "C") {
      const values = take(6); index += 6;
      commands.push({ type, values, relative });
    } else if (type === "S" || type === "Q") {
      const values = take(4); index += 4;
      commands.push({ type, values, relative });
    } else if (type === "A") {
      const values = take(7); index += 7;
      commands.push({ type, values, relative });
    } else if (type === "Z") {
      commands.push({ type, values: [], relative });
    } else {
      index += 1;
    }
  }
  return commands;
}

function flattenPath(source, matrix) {
  const subpaths = [];
  let current = [];
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  const add = (nextX, nextY) => { current.push(point(matrix, nextX, nextY)); x = nextX; y = nextY; };
  for (const command of pathCommands(source)) {
    const v = command.values;
    const rx = (value) => command.relative ? x + value : value;
    const ry = (value) => command.relative ? y + value : value;
    if (command.type === "M") {
      if (current.length > 1) subpaths.push(current);
      current = [];
      x = rx(v[0]); y = ry(v[1]); startX = x; startY = y; current.push(point(matrix, x, y));
    } else if (command.type === "L") add(rx(v[0]), ry(v[1]));
    else if (command.type === "H") add(rx(v[0]), y);
    else if (command.type === "V") add(x, ry(v[0]));
    else if (command.type === "C") {
      const x1 = rx(v[0]), y1 = ry(v[1]), x2 = rx(v[2]), y2 = ry(v[3]), x3 = rx(v[4]), y3 = ry(v[5]);
      for (let step = 1; step <= 8; step += 1) {
        const t = step / 8, u = 1 - t;
        add(u ** 3 * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x3, u ** 3 * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y3);
      }
    } else if (command.type === "Q") {
      const x1 = rx(v[0]), y1 = ry(v[1]), x2 = rx(v[2]), y2 = ry(v[3]);
      for (let step = 1; step <= 8; step += 1) {
        const t = step / 8, u = 1 - t;
        add(u * u * x + 2 * u * t * x1 + t * t * x2, u * u * y + 2 * u * t * y1 + t * t * y2);
      }
    } else if (command.type === "T") {
      add(rx(v[0]), ry(v[1]));
    } else if (command.type === "Z") {
      if (current.length > 1) subpaths.push(current);
      current = [];
      x = startX; y = startY;
    }
  }
  if (current.length > 1) subpaths.push(current);
  return subpaths;
}

function fillSubpaths(subpaths, width, height, rgba) {
  for (let y = 0; y < height; y += 1) {
    const intersections = [];
    for (const path of subpaths) {
      for (let index = 0; index < path.length; index += 1) {
        const [x1, y1] = path[index];
        const [x2, y2] = path[(index + 1) % path.length];
        if ((y1 <= y + 0.5 && y2 > y + 0.5) || (y2 <= y + 0.5 && y1 > y + 0.5)) {
          intersections.push(x1 + ((y + 0.5 - y1) * (x2 - x1)) / (y2 - y1));
        }
      }
    }
    intersections.sort((left, right) => left - right);
    for (let index = 0; index + 1 < intersections.length; index += 2) {
      const from = Math.max(0, Math.floor(intersections[index]));
      const to = Math.min(width - 1, Math.ceil(intersections[index + 1]));
      for (let x = from; x <= to; x += 1) {
        const offset = (y * width + x) * 4;
        rgba[offset] = 0; rgba[offset + 1] = 0; rgba[offset + 2] = 0; rgba[offset + 3] = 255;
      }
    }
  }
}

function drawLine(matrix, x1, y1, x2, y2, thickness, width, height, rgba) {
  const [ax, ay] = point(matrix, x1, y1);
  const [bx, by] = point(matrix, x2, y2);
  const half = Math.max(0.5, thickness / 2);
  const minX = Math.max(0, Math.floor(Math.min(ax, bx) - half - 1));
  const maxX = Math.min(width - 1, Math.ceil(Math.max(ax, bx) + half + 1));
  const minY = Math.max(0, Math.floor(Math.min(ay, by) - half - 1));
  const maxY = Math.min(height - 1, Math.ceil(Math.max(ay, by) + half + 1));
  const dx = bx - ax, dy = by - ay;
  const lengthSquared = dx * dx + dy * dy || 1;
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / lengthSquared));
      const distance = Math.hypot(x - (ax + t * dx), y - (ay + t * dy));
      if (distance <= half) {
        const offset = (y * width + x) * 4;
        rgba[offset] = 0; rgba[offset + 1] = 0; rgba[offset + 2] = 0; rgba[offset + 3] = 255;
      }
    }
  }
}

function viewBoxOf(attributesValue) {
  const values = String(attributesValue ?? "").split(/[\s,]+/).map(Number);
  return values.length === 4 && values.every(Number.isFinite) ? values : undefined;
}

export function rasterizeSvg(svg, options = {}) {
  if (typeof svg !== "string" || !svg.trim().startsWith("<svg")) throw new TypeError("rasterizeSvg requires an SVG string");
  const rootMatch = /<svg\b([^>]*)>/i.exec(svg);
  const rootAttributes = attributes(rootMatch?.[1] ?? "");
  const viewBox = viewBoxOf(rootAttributes.viewBox) ?? [0, 0, numeric(rootAttributes.width, DEFAULT_WIDTH), numeric(rootAttributes.height, DEFAULT_HEIGHT)];
  const width = Math.max(1, Math.round(options.width ?? numeric(rootAttributes.width, DEFAULT_WIDTH)));
  const height = Math.max(1, Math.round(options.height ?? numeric(rootAttributes.height, DEFAULT_HEIGHT)));
  const maxPixels = options.maxPixels ?? 16_000_000;
  if (width * height > maxPixels) throw new RangeError(`Raster target exceeds ${maxPixels} pixels`);
  const diagnostics = [];
  if (/<text\b/i.test(svg)) diagnostics.push({ code: "TEXT_NOT_RASTERIZED", severity: "warning", message: "Text marks are preserved in the SVG but are not rasterized by the bounded adapter" });
  const rgba = new Uint8ClampedArray(width * height * 4);
  const background = options.background === undefined ? undefined : color(options.background);
  if (background !== undefined) for (let index = 0; index < rgba.length; index += 4) rgba.set(background, index);
  const scaleX = width / (viewBox[2] || 1);
  const scaleY = height / (viewBox[3] || 1);
  const rootMatrix = [scaleX, 0, 0, scaleY, -viewBox[0] * scaleX, -viewBox[1] * scaleY];
  const stack = [rootMatrix];
  const tokens = svg.match(/<\/?[^>]+>/g) ?? [];
  for (const token of tokens) {
    if (/^<\/g\b/i.test(token)) { if (stack.length > 1) stack.pop(); continue; }
    if (/^<g\b/i.test(token)) { stack.push(multiply(stack[stack.length - 1], transformOf(attributes(token.slice(1, -1).replace(/^g/i, "").trim()).transform ?? ""))); continue; }
    const name = /^<([A-Za-z]+)/.exec(token)?.[1]?.toLowerCase();
    if (name === undefined) continue;
    const attr = attributes(token.slice(1, token.endsWith("/>") ? -2 : -1).replace(new RegExp(`^${name}`, "i"), "").trim());
    const matrix = stack[stack.length - 1];
    if (name === "rect") {
      const x = numeric(attr.x, 0), y = numeric(attr.y, 0), w = numeric(attr.width, 0), h = numeric(attr.height, 0);
      const corners = [point(matrix, x, y), point(matrix, x + w, y), point(matrix, x + w, y + h), point(matrix, x, y + h)];
      fillSubpaths([corners], width, height, rgba);
    } else if (name === "line") {
      drawLine(matrix, numeric(attr.x1, 0), numeric(attr.y1, 0), numeric(attr.x2, 0), numeric(attr.y2, 0), numeric(attr["stroke-width"], 0.08) * Math.max(scaleX, scaleY), width, height, rgba);
    } else if (name === "path") {
      const subpaths = flattenPath(attr.d ?? "", matrix);
      if (attr.fill !== "none") fillSubpaths(subpaths, width, height, rgba);
      if (attr.stroke !== undefined && attr.stroke !== "none") {
        const thickness = numeric(attr["stroke-width"], 0.08) * Math.max(scaleX, scaleY);
        for (const path of subpaths) for (let index = 0; index < path.length; index += 1) {
          const [x1, y1] = path[index];
          const [x2, y2] = path[(index + 1) % path.length];
          drawLine([1, 0, 0, 1, 0, 0], x1, y1, x2, y2, thickness, width, height, rgba);
        }
      }
    }
  }
  return { width, height, data: rgba, diagnostics };
}

export function createNotationVideoSource(input = {}) {
  const diagnostics = [];
  let layout = input.layout;
  if (typeof layout === "string") {
    try { layout = JSON.parse(layout); } catch { diagnostics.push({ code: "INVALID_LAYOUT_JSON", severity: "error", message: "Layout JSON is not parseable" }); layout = undefined; }
  }
  const render = input.render;
  const svg = typeof render?.svg === "string" ? render.svg : undefined;
  const sourceMap = render?.sourceMap ?? (Array.isArray(layout?.events) ? layout.events.map((event) => ({ sourceId: event.sourceId, pageIndex: event.pageIndex, x: event.x, y: event.y })) : []);
  if (svg === undefined && layout === undefined) diagnostics.push({ code: "MISSING_RENDER_SOURCE", severity: "error", message: "Video notation source needs render.svg or layout JSON" });
  if (svg === undefined && layout !== undefined) diagnostics.push({ code: "LAYOUT_RASTER_NEEDS_SVG", severity: "warning", message: "Layout JSON is available for composition, but rasterization needs the rendered SVG" });
  const root = svg === undefined ? undefined : /<svg\b([^>]*)>/i.exec(svg);
  const rootAttributes = attributes(root?.[1] ?? "");
  const viewBox = viewBoxOf(rootAttributes.viewBox);
  return {
    kind: svg === undefined ? "layout" : "render",
    svg,
    layout,
    sourceMap,
    sourceIds: sourceMap.map((entry) => entry.sourceId),
    width: viewBox?.[2] ?? numeric(rootAttributes.width, DEFAULT_WIDTH),
    height: viewBox?.[3] ?? numeric(rootAttributes.height, DEFAULT_HEIGHT),
    diagnostics,
    rasterize(options = {}) {
      if (svg === undefined) throw new Error("Rasterization requires render.svg; layout JSON alone is not a bitmap");
      return rasterizeSvg(svg, options);
    },
  };
}

function positive(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function eventTimeSeconds(event) {
  const value = event?.timeSeconds ?? event?.startSeconds ?? event?.time;
  return Number.isFinite(value) ? value : undefined;
}

function eventSourceId(event) {
  return event?.sourceId ?? event?.eventId ?? event?.id;
}

function scorePageStarts(sources, events, durationSeconds, fallbackPageSeconds) {
  const bySource = new Map();
  let maxEventTime = 0;
  for (const event of events) {
    const sourceId = eventSourceId(event);
    const time = eventTimeSeconds(event);
    if (sourceId === undefined || time === undefined || time < 0) continue;
    const current = bySource.get(sourceId);
    if (current === undefined || time < current) bySource.set(sourceId, time);
    maxEventTime = Math.max(maxEventTime, time);
  }
  const starts = [0];
  let matched = false;
  for (let index = 1; index < sources.length; index += 1) {
    const ids = Array.isArray(sources[index]?.sourceIds) ? sources[index].sourceIds : [];
    let first = undefined;
    for (const id of ids) {
      const time = bySource.get(id);
      if (time !== undefined && (first === undefined || time < first)) first = time;
    }
    if (first === undefined) {
      starts.push(undefined);
      continue;
    }
    matched = true;
    starts.push(Math.max(starts[index - 1], Math.min(first, durationSeconds)));
  }
  for (let index = 1; index < starts.length; index += 1) {
    if (starts[index] === undefined) starts[index] = Math.min(durationSeconds, starts[index - 1] + fallbackPageSeconds);
  }
  return { starts, matched, maxEventTime };
}

export function frameAtTime(timeline, seconds) {
  const frames = timeline?.frames ?? [];
  if (frames.length === 0) return undefined;
  const time = Math.max(0, Number(seconds) || 0);
  return frames.find((frame) => time >= frame.startSeconds && time < frame.endSeconds) ?? frames[frames.length - 1];
}

export function createNotationVideoTimeline(input = {}, options = {}) {
  const diagnostics = [];
  const sources = Array.isArray(input) ? input : Array.isArray(input.pages) ? input.pages : Array.isArray(input.sources) ? input.sources : [];
  if (sources.length === 0) {
    diagnostics.push({ code: "MISSING_RENDER_SOURCE", severity: "error", message: "A notation video timeline needs at least one notation source" });
  }
  const secondsPerPage = positive(options.secondsPerPage, 2.5);
  const requestedDuration = options.durationSeconds === undefined ? undefined : positive(options.durationSeconds, 0);
  const fallbackDuration = Math.max(secondsPerPage, sources.length * secondsPerPage);
  const events = Array.isArray(input.events) ? input.events : Array.isArray(input.playbackEvents) ? input.playbackEvents : [];
  const fallbackPageSeconds = requestedDuration === undefined ? secondsPerPage : requestedDuration / Math.max(1, sources.length);
  const scored = scorePageStarts(sources, events, requestedDuration ?? Number.POSITIVE_INFINITY, fallbackPageSeconds);
  const durationSeconds = requestedDuration ?? (scored.matched ? Math.max(fallbackDuration, scored.maxEventTime + secondsPerPage) : fallbackDuration);
  const starts = sources.length === 0 ? [] : scored.starts.map((start) => Math.max(0, Math.min(durationSeconds, start)));
  if (starts.length > 0) starts[0] = 0;
  for (let index = 1; index < starts.length; index += 1) starts[index] = Math.max(starts[index - 1], starts[index]);
  const pages = sources.map((source, index) => ({
    index,
    startSeconds: starts[index] ?? 0,
    endSeconds: index + 1 < sources.length ? starts[index + 1] ?? durationSeconds : durationSeconds,
    width: positive(source?.width, DEFAULT_WIDTH),
    height: positive(source?.height, DEFAULT_HEIGHT),
    sourceIds: Array.isArray(source?.sourceIds) ? [...source.sourceIds] : [],
    source,
  }));
  const frames = pages.map((page, index) => ({
    index,
    pageIndex: page.index,
    startSeconds: page.startSeconds,
    endSeconds: index === pages.length - 1 ? durationSeconds : page.endSeconds,
    source: page.source,
    sourceIds: page.sourceIds,
  }));
  for (const frame of frames) frame.endSeconds = Math.max(frame.startSeconds, Math.min(durationSeconds, frame.endSeconds));
  return {
    durationSeconds: pages.length === 0 ? 0 : durationSeconds,
    secondsPerPage,
    timingSource: scored.matched ? "score" : "equal-pages",
    pages,
    frames,
    diagnostics,
  };
}

export function resolveVideoDuration(scoreDurationSeconds, options = {}) {
  const minimum = positive(options.minSeconds, 2.5);
  const maximum = Math.max(minimum, positive(options.maxSeconds, 60));
  const score = positive(scoreDurationSeconds, minimum);
  return {
    scoreDurationSeconds: score,
    durationSeconds: Math.min(maximum, Math.max(minimum, score)),
    capped: score > maximum + 1e-6,
  };
}
