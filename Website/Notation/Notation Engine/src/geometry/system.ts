import { ENGRAVING_STYLE } from '../notation-defaults/engraving-style.js';
import type { ResolvedStyle } from '../config/style.js';

/**
 * §9.18's rule, confirmed across six independent sources with full
 * agreement: a brace connects multiple staves belonging to ONE
 * instrument (the canonical case: a piano declaring `<staves>2</staves>`
 * in MusicXML) -- needs no external grouping metadata, since it's
 * inherent to the part's own declared structure.
 */
export function needsBrace(stavesInPart: number): boolean {
  return stavesInPart >= 2;
}

/**
 * §9.18's barline rule: within a brace group, the barline runs
 * continuously through every staff and the gap between them -- the
 * SAME test as `needsBrace`, by design (both follow from "is this one
 * instrument's own multiple staves?"). Across DIFFERENT parts it is
 * `<part-group><group-barline>yes</group-barline>` that says so, which
 * `partGroupsWithBarline` below reads.
 */
export function needsContinuousBarline(stavesInGroup: number): boolean {
  return needsBrace(stavesInGroup);
}

export interface BraceShape {
  readonly x: number;
  readonly topY: number;
  readonly bottomY: number;
}

/** The brace's vertical extent -- spans from the top staff's own top line to the bottom staff's own bottom line, at a fixed X to the left of the system's first barline/clef. */
export function computeBraceShape(topStaffY: number, bottomStaffY: number, x: number): BraceShape {
  return { x, topY: topStaffY, bottomY: bottomStaffY };
}

/**
 * The air between a left-edge symbol and the first staff line, in staff
 * spaces: a brace or a bracket sits just clear of the staves rather than
 * touching them.
 */
export const LEFT_SYMBOL_GAP = 0.15;

/**
 * How much horizontal room a system's left-edge symbols need BEFORE its
 * first staff line: the brace's own width, plus the gap.
 *
 * A grand staff used to be drawn with the brace starting exactly where the
 * staff lines do, so the brace's own width lay on top of the staves' first
 * space -- visible on any exported piano score. The band is reserved only
 * when there IS a brace, so a single-staff score's layout is untouched.
 */
export function braceLeftBand(braceAdvanceWidth: number): number {
  return braceAdvanceWidth + LEFT_SYMBOL_GAP;
}

/**
 * `<part-group><group-barline>yes`: the parts whose barlines must run
 * through to the next member instead of stopping at their own last staff.
 * Returns, per part index, the LAST member of the group it belongs to --
 * or -1 when that part either is not grouped or is the group's last
 * member, i.e. when there is nothing below it to reach.
 *
 * Expressed per part rather than as a group because that is exactly how
 * the renderer asks the question, one part at a time, as it draws that
 * part's barlines.
 */
export function groupBarlineEnd(
  groups: readonly { barline: boolean; firstPartIndex: number; lastPartIndex: number }[],
  partIndex: number,
): number {
  let end = -1;
  for (const group of groups) {
    if (!group.barline) continue;
    if (partIndex < group.firstPartIndex || partIndex >= group.lastPartIndex) continue;
    end = Math.max(end, group.lastPartIndex);
  }
  return end;
}

export interface BracketShape {
  /** The bracket's spine -- its leftmost line, hooks run right from here. */
  readonly x: number;
  readonly topY: number;
  readonly bottomY: number;
  /** How far each hook reaches toward the staves. */
  readonly hook: number;
  readonly thickness: number;
}

/**
 * The system bracket: one vertical spine down the left edge of a group of
 * parts, with a short hook at the top and the bottom pointing at the
 * music. (A `<group-symbol>line` group takes the same shape with
 * `hook: 0` -- see `renderSystemBracket`.) Height is the group's own extent,
 * exactly as the brace's is for one part's staves.
 *
 * Declines (`undefined`) a group whose extent is not positive: a group of
 * one staff at a zero-height span would otherwise draw a stroke of
 * negative length.
 */
export function computeBracketShape(
  topY: number,
  bottomY: number,
  x: number,
  style: ResolvedStyle = ENGRAVING_STYLE,
  withHooks = true,
): BracketShape | undefined {
  if (!(bottomY > topY)) return undefined;
  return {
    x,
    topY,
    bottomY,
    hook: withHooks ? style.staff.bracketHook : 0,
    thickness: style.stroke.bracket,
  };
}
