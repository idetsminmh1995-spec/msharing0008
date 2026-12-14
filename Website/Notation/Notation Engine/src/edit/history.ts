import type { ScoreDocument } from "../model.js";
import { transposeScore, type TransposeOptions } from "./transpose.js";

export interface ScoreEditCommand {
  readonly label?: string;
  /** Pure transformation: return the next score. The current score is never mutated. */
  readonly apply: (score: ScoreDocument) => ScoreDocument;
}

export interface ScoreHistoryOptions {
  /** Maximum number of retained undo entries. Default 100. */
  readonly limit?: number;
}

interface HistoryEntry {
  readonly score: ScoreDocument;
  readonly label?: string;
}

/**
 * Small, UI-free undo/redo primitive for hosts and Writer. Edit semantics stay
 * in the command function; this class only owns the past/future stacks.
 */
export class ScoreHistory {
  private present: ScoreDocument;
  private past: HistoryEntry[] = [];
  private future: HistoryEntry[] = [];
  private readonly limit: number;

  constructor(initial: ScoreDocument, options: ScoreHistoryOptions = {}) {
    this.present = initial;
    this.limit = Math.max(1, Math.trunc(options.limit ?? 100));
  }

  get score(): ScoreDocument {
    return this.present;
  }

  get canUndo(): boolean {
    return this.past.length > 0;
  }

  get canRedo(): boolean {
    return this.future.length > 0;
  }

  get undoLabel(): string | undefined {
    return this.past.at(-1)?.label;
  }

  get redoLabel(): string | undefined {
    return this.future.at(-1)?.label;
  }

  execute(command: ScoreEditCommand): ScoreDocument {
    const next = command.apply(this.present);
    if (next === this.present) return this.present;
    this.past.push({ score: this.present, ...(command.label === undefined ? {} : { label: command.label }) });
    if (this.past.length > this.limit) this.past.shift();
    this.future = [];
    this.present = next;
    return this.present;
  }

  undo(): ScoreDocument | undefined {
    const entry = this.past.pop();
    if (entry === undefined) return undefined;
    this.future.push({ score: this.present, ...(entry.label === undefined ? {} : { label: entry.label }) });
    this.present = entry.score;
    return this.present;
  }

  redo(): ScoreDocument | undefined {
    const entry = this.future.pop();
    if (entry === undefined) return undefined;
    this.past.push({ score: this.present, ...(entry.label === undefined ? {} : { label: entry.label }) });
    this.present = entry.score;
    return this.present;
  }

  reset(score: ScoreDocument): void {
    this.present = score;
    this.past = [];
    this.future = [];
  }
}

/** A ready-made command for the common case of transposing a whole score. */
export function transposeCommand(options: TransposeOptions, label = "Transpose"): ScoreEditCommand {
  return {
    label,
    apply: (score) => transposeScore(score, options).score,
  };
}
