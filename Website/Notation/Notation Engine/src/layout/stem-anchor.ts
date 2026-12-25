import { BRAVURA_METADATA } from "../smufl/bravura.js";
import type { GlyphAnchors, GlyphBBox } from "../smufl/types.js";

/** Bravura's `engravingDefaults.stemThickness`, in staff spaces. */
export const STEM_THICKNESS = Number(BRAVURA_METADATA.engravingDefaults.stemThickness);

export interface StemHead {
  readonly x: number;
  readonly y: number;
  readonly bBox: GlyphBBox;
  readonly scale?: number;
}

export interface StemAttachment {
  readonly x: number;
  readonly y: number;
  readonly anchored: boolean;
}

export interface FlagAttachment {
  readonly x: number;
  readonly y: number;
  readonly anchored: boolean;
}

export function stemAnchorName(direction: "up" | "down"): "stemUpSE" | "stemDownNW" {
  return direction === "up" ? "stemUpSE" : "stemDownNW";
}

export function flagAnchorName(direction: "up" | "down"): "stemUpNW" | "stemDownSW" {
  return direction === "up" ? "stemUpNW" : "stemDownSW";
}

/**
 * The head a stem attaches to. The stem is drawn at the chord's stem-side edge,
 * so the head whose edge reaches furthest that way owns the stem. When the
 * edges tie (the normal chord case), the bottom head owns an up-stem and the
 * top head owns a down-stem.
 */
export function stemHeadFor<T extends StemHead>(heads: readonly T[], direction: "up" | "down"): T | undefined {
  if (heads.length === 0) return undefined;
  const edge = (head: T): number => head.x + (direction === "up" ? head.bBox.bBoxNE[0] : head.bBox.bBoxSW[0]) * (head.scale ?? 1);
  return heads.reduce((best, head) => {
    const edgeDelta = direction === "up" ? edge(head) - edge(best) : edge(best) - edge(head);
    if (edgeDelta > 1e-9) return head;
    if (edgeDelta < -1e-9) return best;
    const betterY = direction === "up" ? head.y > best.y + 1e-9 : head.y < best.y - 1e-9;
    return betterY ? head : best;
  });
}

/**
 * SMuFL places `stemUpSE` at the stem's lower-right corner and `stemDownNW` at
 * its upper-left corner. The layout stores the stem's centre, so the anchor
 * moves inward by half the stroke. Layout y grows down, hence `- anchor.y`.
 */
export function stemAttachmentFor(
  head: StemHead,
  anchors: GlyphAnchors,
  direction: "up" | "down",
  thickness: number,
  lineSpacing: number,
): StemAttachment {
  const scale = head.scale ?? 1;
  const anchor = anchors[stemAnchorName(direction)];
  if (anchor !== undefined) {
    const anchorX = head.x + anchor[0] * scale * lineSpacing;
    return {
      x: anchorX + (direction === "up" ? -thickness / 2 : thickness / 2),
      y: head.y - anchor[1] * scale * lineSpacing,
      anchored: true,
    };
  }
  const edge = direction === "up" ? head.bBox.bBoxNE[0] : head.bBox.bBoxSW[0];
  return { x: head.x + edge * scale * lineSpacing, y: head.y, anchored: false };
}

/** The flag origin that puts its `stemUpNW` / `stemDownSW` anchor on the stem end. */
export function flagAttachmentFor(
  anchors: GlyphAnchors,
  direction: "up" | "down",
  stemX: number,
  stemY: number,
  scale: number,
  lineSpacing: number,
): FlagAttachment {
  const anchor = anchors[flagAnchorName(direction)];
  if (anchor !== undefined) {
    return { x: stemX - anchor[0] * scale * lineSpacing, y: stemY + anchor[1] * scale * lineSpacing, anchored: true };
  }
  return { x: stemX, y: stemY, anchored: false };
}
