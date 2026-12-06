import assert from "node:assert/strict";

export function assertSvgBoundsEncloseAllMetadata(svg) {
  const viewBoxMatch = svg.match(/viewBox="([^\"]+)"/);
  assert.ok(viewBoxMatch);
  const [viewX, viewY, viewWidth, viewHeight] = viewBoxMatch[1].split(" ").map(Number);
  for (const match of svg.matchAll(/data-bounds="([^\"]+)"/g)) {
    const [x, y, width, height] = match[1].split(",").map(Number);
    assert.ok(x >= viewX - 1e-9);
    assert.ok(y >= viewY - 1e-9);
    assert.ok(x + width <= viewX + viewWidth + 1e-9);
    assert.ok(y + height <= viewY + viewHeight + 1e-9);
  }
}
