import { unzipSync } from "fflate";

export interface ZipReadLimits {
  readonly maxEntries?: number;
  readonly maxExpandedBytes?: number;
}

export const DEFAULT_ZIP_LIMITS: Required<ZipReadLimits> = {
  maxEntries: 1_000,
  maxExpandedBytes: 50_000_000,
};

export type ZipReadResult =
  | { readonly files: Record<string, Uint8Array> }
  | { readonly error: "INVALID_ZIP" | "ZIP_TOO_LARGE"; readonly message: string };

class ZipLimitError extends Error {}

export function unzipBounded(bytes: Uint8Array, limits: ZipReadLimits = {}): ZipReadResult {
  const settings = { ...DEFAULT_ZIP_LIMITS, ...limits };
  let entries = 0;
  let expandedBytes = 0;
  try {
    const files = unzipSync(bytes, {
      filter(file) {
        entries += 1;
        expandedBytes += file.originalSize;
        if (entries > settings.maxEntries) throw new ZipLimitError(`Archive has more than ${settings.maxEntries} entries`);
        if (expandedBytes > settings.maxExpandedBytes) throw new ZipLimitError(`Archive expands beyond ${settings.maxExpandedBytes} bytes`);
        return true;
      },
    });
    return { files };
  } catch (error) {
    if (error instanceof ZipLimitError) return { error: "ZIP_TOO_LARGE", message: error.message };
    return { error: "INVALID_ZIP", message: error instanceof Error ? error.message : String(error) };
  }
}
