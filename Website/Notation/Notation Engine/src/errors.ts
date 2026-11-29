/**
 * What a thrown value means, as text.
 *
 * `catch` binds `unknown` in TypeScript because anything can be thrown --
 * a string, a DOMException, an object from a host library. Every place
 * that puts a caught error into a message or a diagnostic needs the same
 * two-step: read `message` if it is an `Error`, otherwise stringify. Five
 * call sites wrote that expression out by hand, so a sixth could write it
 * slightly differently and a host's non-`Error` throw would read as
 * "[object Object]" in one diagnostic and not in the next.
 */
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
