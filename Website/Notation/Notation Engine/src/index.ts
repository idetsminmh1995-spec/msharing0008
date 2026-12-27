import { SCHEMA_VERSION } from "./model.js";

/** Semantic version of the public API contract. */
export const PUBLIC_API_VERSION = "0.1.0";

/** Version written into every serialized score. */
export const SCORE_SCHEMA_VERSION = SCHEMA_VERSION;

export * from "./fraction.js";
export * from "./pitch.js";
export * from "./duration.js";
export * from "./model.js";
export * from "./build.js";
export * from "./validate.js";
export * from "./serialize.js";

export * from "./smufl/index.js";

export * from "./layout/index.js";

export * from "./render/index.js";

export * from "./mapping/index.js";

export * from "./read/index.js";
export * from "./write/index.js";

export * from "./hit-test.js";
export * from "./edit/transpose.js";
export * from "./edit/commands.js";
export * from "./timing.js";

export * from "./playback/index.js";

export { endingSpans, endingPasses, parseEndingNumbers } from "./repeats.js";
export type { EndingSpan } from "./repeats.js";
