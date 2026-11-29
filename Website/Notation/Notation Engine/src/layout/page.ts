import type { PageConfig, SpacingConfig } from '../config/config.js';
import { computeScrollLayout, type ScrollLayoutMeasureInput } from './scroll.js';
import { justifySystem } from './spacing.js';

/**
 * §16.2: "Measures are packed into systems until the next measure would
 * exceed the usable width, then a system break occurs and the
 * completed system is justified (§14.3). Systems are packed onto pages
 * until the next system would exceed usable height, then a page break
 * occurs." Also: "Respects explicit `<print new-system="yes">`/
 * `new-page="yes">` from MusicXML."
 */
export interface PageMeasureInput {
  readonly measureNumber: number;
  readonly width: number;
  /** From `<print new-system="yes">` on this measure -- forces a system break BEFORE this measure, regardless of remaining width. */
  readonly forceNewSystem?: boolean;
  /** From `<print new-page="yes">` on this measure -- forces a page break BEFORE this measure (which also forces a system break). */
  readonly forceNewPage?: boolean;
  /**
   * §N.1: `<print><system-layout><system-margins><left-margin>`, in staff
   * spaces, measured from the PAGE's own left edge to the system's left
   * edge. It belongs to the system this measure STARTS: a `<print>` in the
   * middle of a system cannot move an edge that system already has, so
   * only the first measure of each system is asked for one.
   */
  readonly systemLeftMargin?: number;
  /** §N.1: the same for `<right-margin>`, measured from the page's right edge. */
  readonly systemRightMargin?: number;
}

export interface PageSystemMeasureLayout {
  readonly measureNumber: number;
  readonly x: number;
  readonly width: number;
}

export interface PageSystem {
  readonly measures: readonly PageSystemMeasureLayout[];
  /**
   * This system's own vertical extent. Every system currently shares the
   * score's single system height, but a page's height is the SUM of its
   * systems' heights rather than a count times one value, so per-system
   * heights (a grand staff on one system, a single staff on the next)
   * can be introduced here without changing a page's own arithmetic.
   */
  readonly height: number;
  /**
   * Where the system's own top sits, measured DOWN FROM THE PAGE'S TOP
   * EDGE. Normally `marginTop + index * height`; with
   * `config.page.verticalJustify` the leftover height of the page is
   * shared out between the systems instead, so the last one lands on the
   * bottom margin. A renderer must use this rather than recomputing the
   * pitch, or the drawing and the placement API would disagree.
   */
  readonly y: number;
  /**
   * §N.1: where this system's own left edge sits, in staff spaces from the
   * page's left edge. Normally `config.marginLeft`, but a `<print>` that
   * starts the system may state a wider one. A renderer must add THIS to a
   * measure's local `x` rather than the page's own margin, or a system with
   * a stated margin would be drawn where the layout did not place it.
   */
  readonly leftMargin: number;
  /**
   * §N.1: this system's own usable width -- `pageWidth` minus its own two
   * margins, which is what its measures were packed and justified against.
   * Narrower than `PageLayout.usableWidth` when the file asked for wider
   * margins.
   */
  readonly width: number;
}

export interface Page {
  readonly systems: readonly PageSystem[];
  /**
   * Where this page's top edge sits in the stacked canvas. Pages are
   * stacked by their real heights plus `config.page.gapBetweenPages`, so
   * a grown page pushes the next one down rather than overlapping it.
   */
  readonly top: number;
  /**
   * The page's own rendered height. Normally `config.pageHeight`, but a
   * system TALLER than the page's usable height cannot be shrunk to fit
   * it, so the page grows to hold it. Without this the system would spill
   * past the page's bottom margin into the next page (overlap) or be cut
   * off by the canvas. Never smaller than `pageHeight`.
   */
  readonly height: number;
}

export interface PageLayout {
  readonly pages: readonly Page[];
  readonly usableWidth: number;
  readonly usableHeight: number;
  /**
   * The sum of every page's own height, plus the gaps between them --
   * the canvas height a page-mode render needs to show all pages without
   * clipping. Equals `pages.length * pageHeight` whenever every page is a
   * normal, non-grown page and `gapBetweenPages` is 0.
   */
  readonly totalHeight: number;
}

/**
 * §N.1: one system's own horizontal extent -- where its left edge sits and
 * how much width it has to pack measures into.
 *
 * The `<print>` that starts a system may state `<system-margins>`. Both
 * numbers are FLOORS on the page's own margins rather than replacements: a
 * file asking for a margin narrower than the host's leaves the host's
 * margin in place (the alternative would run the staves off the sheet or
 * through the brace), while a wider one is honoured. A page is a page: the
 * margins cannot exceed its width, so the result is clamped at zero.
 */
function systemExtent(
  measure: PageMeasureInput | undefined,
  config: PageConfig,
): { leftMargin: number; width: number } {
  const leftMargin = Math.max(config.marginLeft, measure?.systemLeftMargin ?? 0);
  const rightMargin = Math.max(config.marginRight, measure?.systemRightMargin ?? 0);
  return { leftMargin, width: Math.max(0, config.pageWidth - leftMargin - rightMargin) };
}

/**
 * One system's own measures, before justification -- x-positions are LOCAL
 * to this system (each one starts fresh at 0), unlike scroll mode's single
 * continuous timeline. A system's width comes from its FIRST measure, which
 * is the one whose `<print>` starts it.
 */
function groupIntoRawSystems(
  measures: readonly PageMeasureInput[],
  config: PageConfig,
): PageMeasureInput[][] {
  const systems: PageMeasureInput[][] = [];
  let current: PageMeasureInput[] = [];
  let currentWidth = 0;
  let currentUsable = 0;

  for (const m of measures) {
    const wouldOverflow = current.length > 0 && currentWidth + m.width > currentUsable;
    if (
      current.length > 0 &&
      (m.forceNewSystem === true || m.forceNewPage === true || wouldOverflow)
    ) {
      systems.push(current);
      current = [];
      currentWidth = 0;
    }
    if (current.length === 0) currentUsable = systemExtent(m, config).width;
    current.push(m);
    currentWidth += m.width;
  }
  if (current.length > 0) systems.push(current);
  return systems;
}

/** Raw systems (each a measure array) grouped into pages -- accumulating `systemHeight` per system until the next would overflow the usable page height, or that system's first measure forces a page break. */
function groupIntoRawPages(
  rawSystems: readonly PageMeasureInput[][],
  systemHeight: number,
  usableHeight: number,
  /** Extra space the FIRST page must leave above its first system. */
  firstPageTopInset = 0,
): PageMeasureInput[][][] {
  const pages: PageMeasureInput[][][] = [];
  let current: PageMeasureInput[][] = [];
  let currentHeight = 0;
  /** Height the current page has to spend on systems. */
  const capacity = (): number =>
    pages.length === 0 ? Math.max(0, usableHeight - firstPageTopInset) : usableHeight;

  for (const system of rawSystems) {
    const firstMeasure = system[0];
    const wouldOverflow = current.length > 0 && currentHeight + systemHeight > capacity();
    if (current.length > 0 && (firstMeasure?.forceNewPage === true || wouldOverflow)) {
      pages.push(current);
      current = [];
      currentHeight = 0;
    }
    current.push(system);
    currentHeight += systemHeight;
  }
  if (current.length > 0) pages.push(current);
  return pages;
}

/**
 * A page's own rendered height: the configured page height, unless a
 * single system is taller than that page's usable height. A system
 * cannot be shrunk to fit -- its height is the staff stack plus the room
 * its own content needs -- so a page holding one grows to hold it rather
 * than letting the system spill past the bottom margin. A normal page's
 * systems already fit inside the usable height, so the result is then
 * exactly the configured page height.
 */
function pageHeightForSystems(
  systems: readonly PageSystem[],
  configuredPageHeight: number,
  marginTop: number,
  marginBottom: number,
  /** Top-to-top pitch between systems; defaults to the systems' own height. */
  pitch = systems[0]?.height ?? 0,
  firstSystemInset = 0,
): number {
  const contentHeight = firstSystemInset + systems.length * pitch;
  return Math.max(configuredPageHeight, marginTop + contentHeight + marginBottom);
}

/**
 * The vertical spacing a FILE itself asked for, in staff spaces.
 *
 * Parsed from `<print><system-layout>`. Both numbers are minimums: a
 * score's own layout is treated the way `staff-distance` is, as a floor
 * this engine may exceed when its own staff stack needs more room.
 */
export interface PageVerticalSpacing {
  /** `<system-distance>`: top of one system to the top of the next. */
  readonly systemDistance?: number;
  /** `<top-system-distance>`: the page's top edge to the first system's top staff line. */
  readonly topSystemDistance?: number;
  /**
   * How far the first staff line sits below the top of a system's box, so
   * `topSystemDistance` can be measured from the ink the file means rather
   * than from this engine's own headroom. Absent means the box's top.
   */
  readonly firstStaffInset?: number;
}

/**
 * §16.2's full algorithm. `systemHeight` is a single fixed value applied
 * to every system -- a stated simplification; a real score with a grand
 * staff on some systems and a single staff on others would need a
 * per-system height, not yet computed here.
 *
 * `§14.3`'s own policy that "the final system of a piece is not
 * stretched (ragged-right)" is applied to the literal last system of
 * the whole piece (the last system on the last page), not the last
 * system of each individual page -- a page break is not the end of the
 * piece.
 */
export function computePageLayout(
  measures: readonly PageMeasureInput[],
  systemHeight: number,
  config: PageConfig,
  spacingConfig: SpacingConfig,
  verticalSpacing?: PageVerticalSpacing,
): PageLayout {
  const usableWidth = config.pageWidth - config.marginLeft - config.marginRight;
  const usableHeight = config.pageHeight - config.marginTop - config.marginBottom;

  /**
   * §16.3's `<system-distance>`: the file's own top-to-top pitch between
   * systems, in staff spaces. Taken as a FLOOR, never as a replacement --
   * a pitch smaller than the staff stack would overlap one system's
   * staves with the next one's, and the file's number was measured
   * against the file's own engraving, not this engine's.
   */
  const pitch = Math.max(systemHeight, verticalSpacing?.systemDistance ?? 0);
  /**
   * `<top-system-distance>` is measured, as MusicXML defines it, from the
   * page's top EDGE to the first system's top STAFF LINE, so that is the
   * line placed at exactly that distance: the box's own headroom above it
   * and the page's top margin are both deducted rather than added. The
   * margin is a floor -- a file asking for less room than the host's own
   * margin gets the margin.
   */
  const firstSystemInset = Math.max(
    0,
    (verticalSpacing?.topSystemDistance ?? 0) -
      (verticalSpacing?.firstStaffInset ?? 0) -
      config.marginTop,
  );

  const rawSystems = groupIntoRawSystems(measures, config);
  const rawPages = groupIntoRawPages(rawSystems, pitch, usableHeight, firstSystemInset);

  const pages: Omit<Page, 'top'>[] = rawPages.map((pageSystems, pageIndex) => {
    const systems: PageSystem[] = pageSystems.map((systemMeasures, systemIndexOnPage) => {
      const isLastSystemOfPiece =
        pageIndex === rawPages.length - 1 && systemIndexOnPage === pageSystems.length - 1;
      // §N.1: this system's own edges, which its first measure's `<print>`
      // may have widened. Everything below -- packing, the single-measure
      // fill, the justification target -- uses THIS width, not the page's.
      const extent = systemExtent(systemMeasures[0], config);
      const usable = extent.width;

      const scrollInput: ScrollLayoutMeasureInput[] = systemMeasures.map((m) => ({
        measureNumber: m.measureNumber,
        width: m.width,
      }));
      const local = computeScrollLayout(scrollInput);
      const positions = local.measures.map((m) => m.x);
      const originalWidths = local.measures.map((m) => m.width);

      // A system of exactly ONE measure has no internal gap for
      // justifySystem to stretch (it only redistributes space BETWEEN
      // measures) -- real engraving still fills such a system's own
      // width to the full usable width when it isn't the ragged-right
      // final system, so that case is handled directly here, UNLESS the
      // measure is already wider than usable (§14's own "allow the
      // overflow" policy, which this must not override by stretching it
      // even further).
      if (local.measures.length === 1) {
        const only = local.measures[0];
        if (only === undefined)
          return {
            measures: [],
            height: systemHeight,
            y: 0,
            leftMargin: extent.leftMargin,
            width: usable,
          };
        const shouldFillWidth = !isLastSystemOfPiece && only.width < usable;
        const width = shouldFillWidth ? usable : only.width;
        return {
          measures: [{ measureNumber: only.measureNumber, x: 0, width }],
          height: systemHeight,
          y: 0,
          leftMargin: extent.leftMargin,
          width: usable,
        };
      }

      // justifySystem stretches each measure's own START position, and
      // its target is where the LAST start should land. Pointing that at
      // `usableWidth` would put the last start on the right margin and
      // leave the measure that starts there no width at all -- a zero-
      // width final bar, its notes piled on the margin. The last measure
      // keeps its own natural width instead, so the target is the margin
      // minus that width.
      const lastOwnWidth = originalWidths[originalWidths.length - 1] ?? 0;
      const justifyTarget = Math.max(0, usable - lastOwnWidth);
      const finalPositions = isLastSystemOfPiece
        ? positions
        : justifySystem(positions, justifyTarget, spacingConfig);
      const wasActuallyJustified = !isLastSystemOfPiece && finalPositions !== positions;

      // justifySystem stretches each measure's own START position, not
      // its width directly -- a measure's real, POST-justification width
      // is the gap to the next measure's own (also stretched) start, and
      // the LAST measure of a JUSTIFIED system fills the remaining
      // usable width exactly, so that system's last barline lands
      // precisely at the right margin. Both the ragged-right
      // (last-system-of-the-piece) case AND a system justifySystem
      // itself declined to stretch (a single too-wide measure, or
      // config.justify === false) instead keep every measure's own
      // ORIGINAL width unchanged.
      const systemMeasureLayouts: PageSystemMeasureLayout[] = local.measures.map((m, i) => {
        const x = finalPositions[i] ?? m.x;
        if (!wasActuallyJustified) {
          return { measureNumber: m.measureNumber, x, width: originalWidths[i] ?? m.width };
        }
        const nextX = i + 1 < finalPositions.length ? finalPositions[i + 1] : usable;
        const width = (nextX ?? usable) - x;
        return { measureNumber: m.measureNumber, x, width };
      });

      return {
        measures: systemMeasureLayouts,
        height: systemHeight,
        y: 0,
        leftMargin: extent.leftMargin,
        width: usable,
      };
    });
    // `<top-system-distance>` is the page's own top: it applies to the
    // FIRST page only, and every later sheet starts at the top margin.
    const topInset = pageIndex === 0 ? firstSystemInset : 0;
    const pageHeight = pageHeightForSystems(
      systems,
      config.pageHeight,
      config.marginTop,
      config.marginBottom,
      pitch,
      topInset,
    );
    return {
      systems: spreadSystems(systems, pageHeight, config, pitch, topInset),
      height: pageHeight,
    };
  });

  // Pages are stacked by their real heights, with the configured gap
  // between the sheets, so a grown page pushes the next one down.
  const gap = config.gapBetweenPages ?? 0;
  let pageTop = 0;
  const stacked = pages.map((page) => {
    const placed = { ...page, top: pageTop };
    pageTop += page.height + gap;
    return placed;
  });
  // The last gap is not part of the canvas: it is space under the last
  // sheet, not between two sheets.
  const totalHeight = Math.max(0, pageTop - (stacked.length > 0 ? gap : 0));

  return { pages: stacked, usableWidth, usableHeight, totalHeight };
}

/**
 * The "page fill threshold": the fraction of a page's usable height that
 * must already be covered before its systems are spread to fill the
 * rest. Below it a lightly-filled page keeps its natural pitch and the
 * leftover stays at the bottom.
 */
const DEFAULT_FILL_THRESHOLD = 0.7;

/**
 * The vertical pitch of one page's systems.
 *
 * Without `verticalJustify` every system sits at `marginTop + i * height`,
 * which leaves whatever height the page has left unused at the bottom.
 * With it, that leftover is shared between the GAPS (so `n` systems have
 * `n - 1` gaps): the last system then ends exactly on the bottom margin,
 * which is what makes a page look full rather than half-empty. A page
 * holding one system is left alone -- spreading one item across a page
 * just moves it.
 */
function spreadSystems(
  systems: readonly PageSystem[],
  pageHeight: number,
  config: PageConfig,
  /** Top-to-top pitch; defaults to the systems' own height. */
  pitch = systems[0]?.height ?? 0,
  firstSystemInset = 0,
): PageSystem[] {
  const placed = systems.map((system, index) => ({
    ...system,
    y: config.marginTop + firstSystemInset + index * pitch,
  }));
  if (config.verticalJustify !== true || placed.length < 2) return placed;
  const content = firstSystemInset + placed.length * pitch;
  const usable = pageHeight - config.marginTop - config.marginBottom;
  const slack = usable - content;
  if (!Number.isFinite(slack) || slack <= 0) return placed;
  // The "page fill threshold": a page that is only a third full is not
  // stretched to fill, or three systems on an A4 sheet end up sixty
  // staff spaces apart. Below the threshold the systems keep their
  // natural pitch and the leftover stays at the bottom.
  const threshold = config.fillThreshold ?? DEFAULT_FILL_THRESHOLD;
  if (content < usable * threshold) return placed;
  const step = slack / (placed.length - 1);
  return placed.map((system, index) => ({
    ...system,
    y: config.marginTop + index * (pitch + step),
  }));
}
