/**
 * How serious a diagnostic is.
 *
 * Seven modules report findings -- the two parsers, timing, alignment,
 * drums, mapping, spacing and repeat resolution -- and each keeps its own
 * diagnostic INTERFACE on purpose, because each states a finding in its
 * own terms (a MIDI byte offset is not a measure number). The severity
 * vocabulary is the one part that is not theirs to decide: `error`,
 * `warning` and `info` mean the same thing in all seven, and the renderer
 * merges all seven lists into one that a host then filters by this exact
 * value.
 *
 * They used to be seven identical `'error' | 'warning' | 'info'` unions,
 * so a fourth level would have had to be added in seven places and the
 * one that was missed would have been the one a host filters on.
 */
export type DiagnosticSeverity = 'error' | 'warning' | 'info';
