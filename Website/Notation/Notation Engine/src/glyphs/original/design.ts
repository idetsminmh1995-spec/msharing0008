/**
 * Part W.2: the design grid every original glyph is drawn on.
 *
 * One staff space is the unit. Glyph paths are written in staff spaces with
 * the y axis pointing UP, matching the coordinate convention the existing
 * `GlyphBBox` type already uses, and flipped once at render time. A staff
 * space is 250 design units out of a 1000-unit em, which is where the
 * numbers in this directory come from when they are not round: a half space
 * is 125 units, a stem thickness 120 units (0.12 spaces).
 */
export const DESIGN_UNITS_PER_EM = 1000;
export const DESIGN_UNITS_PER_STAFF_SPACE = 250;
export const STEM_THICKNESS = 0.12;
export const STAFF_LINE_THICKNESS = 0.13;

export interface Box {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

const round = (value: number): number => Math.round(value * 1000) / 1000;
const fmt = (value: number): string => String(round(value));

/** A closed ellipse as four cubic Béziers, written out deterministically. */
export function ellipsePath(cx: number, cy: number, rx: number, ry: number): string {
  const k = 0.5522847498;
  const ox = round(rx * k);
  const oy = round(ry * k);
  const [x, y] = [round(cx), round(cy)];
  const [l, r] = [round(cx - rx), round(cx + rx)];
  const [b, t] = [round(cy - ry), round(cy + ry)];
  return (
    `M${fmt(l)} ${fmt(y)}` +
    `C${fmt(l)} ${fmt(y + oy)} ${fmt(x - ox)} ${fmt(t)} ${fmt(x)} ${fmt(t)}` +
    `C${fmt(x + ox)} ${fmt(t)} ${fmt(r)} ${fmt(y + oy)} ${fmt(r)} ${fmt(y)}` +
    `C${fmt(r)} ${fmt(y - oy)} ${fmt(x + ox)} ${fmt(b)} ${fmt(x)} ${fmt(b)}` +
    `C${fmt(x - ox)} ${fmt(b)} ${fmt(l)} ${fmt(y - oy)} ${fmt(l)} ${fmt(y)}Z`
  );
}

/** A closed rectangle, counter-clockwise from the lower left. */
export function rectPath(x0: number, y0: number, x1: number, y1: number): string {
  return `M${fmt(x0)} ${fmt(y0)}L${fmt(x1)} ${fmt(y0)}L${fmt(x1)} ${fmt(y1)}L${fmt(x0)} ${fmt(y1)}Z`;
}

/** An open polyline through the given points. */
export function polylinePath(points: readonly (readonly [number, number])[]): string {
  const [first, ...rest] = points;
  if (first === undefined) return '';
  return `M${fmt(first[0])} ${fmt(first[1])}${rest
    .map(([x, y]) => `L${fmt(x)} ${fmt(y)}`)
    .join('')}`;
}

/**
 * An Archimedean spiral as connected cubic arcs. The treble clef's head is
 * this shape; drawing it parametrically keeps it smooth at every size and
 * keeps the numbers in the source meaningful (radius, turns) rather than a
 * wall of hand-tuned control points.
 */
export function spiralPath(
  cx: number,
  cy: number,
  startRadius: number,
  endRadius: number,
  turns: number,
  segments = 12,
): string {
  const pointAt = (t: number): [number, number] => {
    const angle = -Math.PI / 2 + t * turns * Math.PI * 2;
    const radius = startRadius + (endRadius - startRadius) * t;
    return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
  };
  const parts: string[] = [];
  for (let index = 0; index < segments; index += 1) {
    const t0 = index / segments;
    const t1 = (index + 1) / segments;
    const [x0, y0] = pointAt(t0);
    const [x1, y1] = pointAt(t1);
    const tm = (t0 + t1) / 2;
    const [xm, ym] = pointAt(tm);
    // The mid-point pulled outward is the control point; a quadratic through
    // it passes close to the true arc and stays short in the source.
    const controlX = 2 * xm - (x0 + x1) / 2;
    const controlY = 2 * ym - (y0 + y1) / 2;
    parts.push(
      `${index === 0 ? `M${fmt(x0)} ${fmt(y0)}` : ''}Q${fmt(controlX)} ${fmt(controlY)} ${fmt(x1)} ${fmt(y1)}`,
    );
  }
  return parts.join('');
}

/** A thick tapering stroke as a closed outline: two edges joined at the ends. */
export function taperedStrokePath(
  from: readonly [number, number],
  to: readonly [number, number],
  thickness: number,
  taper = 0.6,
): string {
  const [x0, y0] = from;
  const [x1, y1] = to;
  const length = Math.hypot(x1 - x0, y1 - y0) || 1;
  const nx = -(y1 - y0) / length;
  const ny = (x1 - x0) / length;
  const half = thickness / 2;
  const farHalf = (thickness / 2) * taper;
  return (
    `M${fmt(x0 + nx * half)} ${fmt(y0 + ny * half)}` +
    `L${fmt(x1 + nx * farHalf)} ${fmt(y1 + ny * farHalf)}` +
    `L${fmt(x1 - nx * farHalf)} ${fmt(y1 - ny * farHalf)}` +
    `L${fmt(x0 - nx * half)} ${fmt(y0 - ny * half)}Z`
  );
}

const CURVE_SAMPLES = 16;

/**
 * The exact bounding box of a path, sampled: straight segments contribute
 * their endpoints, curves contribute their control hull sampled at a fixed
 * resolution. Fixed resolution rather than adaptive, because a glyph's
 * measured box must be the same number on every machine and every run.
 */
export function pathBBox(path: string): Box {
  const tokens = path.match(/[MLCQZHV]|-?\d*\.?\d+/g) ?? [];
  let index = 0;
  let command = '';
  let current: [number, number] = [0, 0];
  let start: [number, number] = [0, 0];
  let box: Box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };

  const include = (x: number, y: number): void => {
    box = {
      minX: Math.min(box.minX, x),
      minY: Math.min(box.minY, y),
      maxX: Math.max(box.maxX, x),
      maxY: Math.max(box.maxY, y),
    };
  };
  const number = (): number => Number(tokens[index++]);
  const cubic = (
    p0: [number, number],
    p1: [number, number],
    p2: [number, number],
    p3: [number, number],
  ): void => {
    for (let step = 0; step <= CURVE_SAMPLES; step += 1) {
      const t = step / CURVE_SAMPLES;
      const u = 1 - t;
      const a = u * u * u;
      const b = 3 * u * u * t;
      const c = 3 * u * t * t;
      const d = t * t * t;
      include(
        a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0],
        a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1],
      );
    }
  };

  while (index < tokens.length) {
    const token = tokens[index];
    if (token !== undefined && /^[A-Z]$/.test(token)) {
      command = token;
      index += 1;
      if (command === 'Z') {
        current = start;
        continue;
      }
    }
    if (command === 'M') {
      current = [number(), number()];
      start = current;
      include(current[0], current[1]);
      command = 'L';
    } else if (command === 'L') {
      current = [number(), number()];
      include(current[0], current[1]);
    } else if (command === 'H') {
      current = [number(), current[1]];
      include(current[0], current[1]);
    } else if (command === 'V') {
      current = [current[0], number()];
      include(current[0], current[1]);
    } else if (command === 'C') {
      const control1: [number, number] = [number(), number()];
      const control2: [number, number] = [number(), number()];
      const end: [number, number] = [number(), number()];
      cubic(current, control1, control2, end);
      current = end;
    } else if (command === 'Q') {
      const control: [number, number] = [number(), number()];
      const end: [number, number] = [number(), number()];
      cubic(
        current,
        [
          current[0] + (2 / 3) * (control[0] - current[0]),
          current[1] + (2 / 3) * (control[1] - current[1]),
        ],
        [end[0] + (2 / 3) * (control[0] - end[0]), end[1] + (2 / 3) * (control[1] - end[1])],
        end,
      );
      current = end;
    } else {
      index += 1;
    }
  }
  return box;
}

/** How many drawing commands a path uses -- the compactness measure. */
export function pathCommandCount(path: string): number {
  return (path.match(/[MLCQZHV]/g) ?? []).length;
}

/** Scale every coordinate by a factor, so one geometry serves every size. */
export function scalePath(path: string, factor: number): string {
  return path.replace(/-?\d*\.?\d+/g, (raw) => fmt(Number(raw) * factor));
}

/**
 * A path scaled about the origin and then shifted -- one shape reused at
 * another size and place.
 *
 * `scalePath` alone cannot do this: it rewrites every number without
 * knowing whether it is an x or a y, so a translation would land on the
 * wrong member of each coordinate pair. This walks the commands instead,
 * which also keeps `H`/`V` (single-coordinate) honest.
 */
export function transformPath(
  path: string,
  options: { readonly scale?: number; readonly dx?: number; readonly dy?: number },
): string {
  const scale = options.scale ?? 1;
  const dx = options.dx ?? 0;
  const dy = options.dy ?? 0;
  const tokens = path.match(/[MLCQZHV]|-?\d*\.?\d+/g) ?? [];
  const out: string[] = [];
  let index = 0;
  let command = '';
  const number = (): number => Number(tokens[index++]);
  const pair = (): string => `${fmt(number() * scale + dx)} ${fmt(number() * scale + dy)}`;
  while (index < tokens.length) {
    const token = tokens[index];
    if (token !== undefined && /^[A-Z]$/.test(token)) {
      command = token;
      out.push(command);
      index += 1;
      if (command === 'Z') continue;
    }
    if (command === 'M' || command === 'L') {
      out.push(pair());
    } else if (command === 'C') {
      out.push(pair(), pair(), pair());
    } else if (command === 'Q') {
      out.push(pair(), pair());
    } else if (command === 'H') {
      out.push(fmt(number() * scale + dx));
    } else if (command === 'V') {
      out.push(fmt(number() * scale + dy));
    } else {
      index += 1;
    }
  }
  return out.join(' ');
}
