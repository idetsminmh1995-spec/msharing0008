import { SCHEMA_VERSION } from "./model.js";

/** Semantic version of the public API contract. */
export const PUBLIC_API_VERSION = "0.8.0";

/** Version written into every serialized score. */
export const SCORE_SCHEMA_VERSION = SCHEMA_VERSION;

/**
 * Public entry point for the M Sharing Notation Engine.
 *
 * Phase 1 exposes the score model, exact timing helpers, builders,
 * validation, and versioned JSON serialization. File readers, the
 * playback timeline, and rendering arrive in later phases.
 */
export * from "./fraction.js";
export * from "./pitch.js";
export * from "./duration.js";
export * from "./model.js";
export * from "./build.js";
export * from "./validate.js";
export * from "./serialize.js";

export * from "./read/index.js";

export * from "./timeline/index.js";

export * from "./midi/index.js";

export * from "./geometry/index.js";

export * from "./layout/index.js";

export * from "./svg/index.js";

export * from "./consistency.js";
