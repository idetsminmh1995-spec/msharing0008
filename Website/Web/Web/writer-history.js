export class WriterHistory {
  constructor(initial, options = {}) {
    this.present = initial;
    this.past = [];
    this.future = [];
    this.limit = Math.max(1, Math.trunc(options.limit ?? 100));
  }

  get score() {
    return this.present;
  }

  get canUndo() {
    return this.past.length > 0;
  }

  get canRedo() {
    return this.future.length > 0;
  }

  get undoLabel() {
    return this.past.at(-1)?.label;
  }

  get redoLabel() {
    return this.future.at(-1)?.label;
  }

  execute(command) {
    const next = command.apply(this.present);
    if (next === this.present) return this.present;
    this.past.push({ score: this.present, ...(command.label === undefined ? {} : { label: command.label }) });
    if (this.past.length > this.limit) this.past.shift();
    this.future = [];
    this.present = next;
    return this.present;
  }

  undo() {
    const entry = this.past.pop();
    if (entry === undefined) return undefined;
    this.future.push({ score: this.present, ...(entry.label === undefined ? {} : { label: entry.label }) });
    this.present = entry.score;
    return this.present;
  }

  redo() {
    const entry = this.future.pop();
    if (entry === undefined) return undefined;
    this.past.push({ score: this.present, ...(entry.label === undefined ? {} : { label: entry.label }) });
    this.present = entry.score;
    return this.present;
  }

  reset(score) {
    this.present = score;
    this.past = [];
    this.future = [];
  }
}

export function transposeCommand(engine, options, label = "Transpose") {
  if (engine === null || typeof engine !== "object" || typeof engine.transposeScore !== "function") {
    throw new TypeError("transposeCommand requires a Notation Engine with transposeScore()");
  }
  return {
    label,
    apply: (score) => engine.transposeScore(score, options).score,
  };
}
