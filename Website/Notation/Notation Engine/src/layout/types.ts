import type { Diagnostic, ScoreDocument } from "../model.js";

export interface LayoutOptions {
  readonly pageWidth?: number;
  readonly pageHeight?: number;
  readonly margin?: number;
  readonly staffHeight?: number;
  readonly staffGap?: number;
  readonly systemGap?: number;
  readonly measureGap?: number;
  readonly minMeasureWidth?: number;
  readonly justify?: boolean;
}

export interface StaffPlacement {
  readonly partId: string;
  readonly staffNumber: number;
  readonly centerY: number;
}

export interface SystemLayout {
  readonly index: number;
  readonly pageIndex: number;
  readonly measureIndexes: readonly number[];
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly staffPlacements: readonly StaffPlacement[];
}

export interface PageLayout {
  readonly index: number;
  readonly width: number;
  readonly height: number;
  readonly margin: number;
  readonly systems: readonly SystemLayout[];
}

export interface MeasureLayout {
  readonly measureIndex: number;
  readonly pageIndex: number;
  readonly systemIndex: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface LaidOutScore {
  readonly score: ScoreDocument;
  readonly pages: readonly PageLayout[];
  readonly systems: readonly SystemLayout[];
  readonly measures: readonly MeasureLayout[];
  readonly diagnostics: readonly Diagnostic[];
}
