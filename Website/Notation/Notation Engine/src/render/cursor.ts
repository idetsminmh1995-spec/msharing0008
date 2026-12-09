export interface CursorShapeOptions {
  readonly x: number;
  readonly staffTop: number;
  readonly staffBottom: number;
  readonly label?: string;
  readonly width?: number;
  readonly topPadding?: number;
  readonly bottomPadding?: number;
}

export interface CursorShape {
  readonly path: string;
  readonly top: number;
  readonly bottom: number;
  readonly left: number;
  readonly right: number;
  readonly labelX: number;
  readonly labelY: number;
  readonly labelFontSize: number;
}

export interface CursorSvgOptions extends CursorShapeOptions {
  readonly color: string;
  readonly strokeWidth?: number;
  readonly labelColor?: string;
  readonly labelOpacity?: number;
}

const DEFAULT_WIDTH = 1.5;
const DEFAULT_TOP_PADDING = 1.2;
const DEFAULT_BOTTOM_PADDING = 1.5;
const LABEL_FONT_SIZE = 0.85;

function number(value: number): string {
  return String(Number(value.toFixed(4)));
}

export function computeCursorShape(options: CursorShapeOptions): CursorShape {
  const half = (options.width ?? DEFAULT_WIDTH) / 2;
  const top = options.staffTop - (options.topPadding ?? DEFAULT_TOP_PADDING);
  const bottom = options.staffBottom + (options.bottomPadding ?? DEFAULT_BOTTOM_PADDING);
  const left = options.x - half;
  const right = options.x + half;
  const radius = half;
  const shoulder = bottom - Math.max(0.8, radius);
  const path = [
    `M ${number(left)} ${number(top + radius)}`,
    `A ${number(radius)} ${number(radius)} 0 0 1 ${number(right)} ${number(top + radius)}`,
    `L ${number(right)} ${number(shoulder)}`,
    `C ${number(right)} ${number(bottom - 0.35)} ${number(options.x + half * 0.35)} ${number(bottom - 0.12)} ${number(options.x)} ${number(bottom)}`,
    `C ${number(options.x - half * 0.35)} ${number(bottom - 0.12)} ${number(left)} ${number(bottom - 0.35)} ${number(left)} ${number(shoulder)}`,
    "Z",
  ].join(" ");
  return {
    path,
    top,
    bottom,
    left,
    right,
    labelX: options.x,
    labelY: options.staffTop - 0.15,
    labelFontSize: LABEL_FONT_SIZE,
  };
}

export function cursorSvg(options: CursorSvgOptions): string {
  const shape = computeCursorShape(options);
  const stroke = options.strokeWidth ?? 0.22;
  const label = options.label === undefined || options.label.length === 0
    ? ""
    : `<text x="${number(shape.labelX)}" y="${number(shape.labelY)}" font-size="${number(shape.labelFontSize)}" text-anchor="middle" fill="${options.labelColor ?? options.color}" fill-opacity="${number(options.labelOpacity ?? 0.7)}">${options.label.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</text>`;
  return `<g data-cursor="playhead"><path d="${shape.path}" fill="none" stroke="${options.color}" stroke-width="${number(stroke)}" stroke-linecap="round" stroke-linejoin="round"/>${label}</g>`;
}
