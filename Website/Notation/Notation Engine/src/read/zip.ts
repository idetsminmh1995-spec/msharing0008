import { inflateRawSync } from "node:zlib";
import type { Diagnostic } from "../model.js";
import { diagnostic, loss, type LossReport } from "./types.js";

export interface ZipEntry {
  readonly name: string;
  readonly data: Uint8Array;
  readonly method: number;
  readonly compressedSize: number;
  readonly uncompressedSize: number;
}

export interface ZipReadResult {
  readonly entries: ReadonlyMap<string, ZipEntry>;
  readonly diagnostics: readonly Diagnostic[];
  readonly losses: readonly LossReport[];
}

export interface ZipLimits {
  readonly maxEntries: number;
  readonly maxUncompressedBytes: number;
}

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;

function safeEntryName(name: string): boolean {
  if (name.length === 0 || name.length > 512 || name.includes("\0")) return false;
  if (name.startsWith("/") || name.startsWith("\\") || /^[A-Za-z]:/.test(name)) return false;
  const normalized = name.replace(/\\/g, "/");
  return !normalized.split("/").some((segment) => segment === "..");
}

export function readZip(bytes: Uint8Array, limits: ZipLimits): ZipReadResult {
  const diagnostics: Diagnostic[] = [];
  const losses: LossReport[] = [];
  const entries = new Map<string, ZipEntry>();
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u16 = (offset: number): number => view.getUint16(offset, true);
  const u32 = (offset: number): number => view.getUint32(offset, true);

  let eocd = -1;
  const minimum = Math.max(0, bytes.length - 22 - 0xffff);
  for (let offset = bytes.length - 22; offset >= minimum; offset -= 1) {
    if (u32(offset) === EOCD_SIGNATURE) {
      eocd = offset;
      break;
    }
  }
  if (eocd < 0) {
    diagnostics.push(diagnostic("MALFORMED_ZIP", "ZIP end-of-central-directory record was not found"));
    return { entries, diagnostics, losses };
  }
  const entryCount = u16(eocd + 10);
  const centralSize = u32(eocd + 12);
  const centralOffset = u32(eocd + 16);
  if (entryCount === 0xffff || centralSize === 0xffffffff || centralOffset === 0xffffffff) {
    diagnostics.push(diagnostic("UNSUPPORTED_ZIP64", "ZIP64 archives are not supported"));
    return { entries, diagnostics, losses };
  }
  if (centralOffset + centralSize > bytes.length) {
    diagnostics.push(diagnostic("MALFORMED_ZIP", "ZIP central directory extends past the archive"));
    return { entries, diagnostics, losses };
  }
  if (entryCount > limits.maxEntries) {
    diagnostics.push(diagnostic("TOO_MANY_ENTRIES", `ZIP has more than ${limits.maxEntries} entries`));
    return { entries, diagnostics, losses };
  }

  let totalUncompressed = 0;
  let position = centralOffset;
  for (let index = 0; index < entryCount; index += 1) {
    if (position + 46 > bytes.length || u32(position) !== CENTRAL_SIGNATURE) {
      diagnostics.push(diagnostic("MALFORMED_ZIP", "ZIP central directory entry is malformed"));
      break;
    }
    const method = u16(position + 10);
    const compressedSize = u32(position + 20);
    const uncompressedSize = u32(position + 24);
    const nameLength = u16(position + 28);
    const extraLength = u16(position + 30);
    const commentLength = u16(position + 32);
    const localOffset = u32(position + 42);
    const nameStart = position + 46;
    const nameEnd = nameStart + nameLength;
    if (nameEnd > bytes.length) {
      diagnostics.push(diagnostic("MALFORMED_ZIP", "ZIP entry name extends past the archive"));
      break;
    }
    const name = new TextDecoder("utf-8", { fatal: false }).decode(bytes.subarray(nameStart, nameEnd));
    position = nameEnd + extraLength + commentLength;
    if (!safeEntryName(name)) {
      diagnostics.push(diagnostic("UNSAFE_ARCHIVE_PATH", `Unsafe ZIP entry path ${name}`, name));
      continue;
    }
    totalUncompressed += uncompressedSize;
    if (totalUncompressed > limits.maxUncompressedBytes) {
      diagnostics.push(diagnostic("ARCHIVE_TOO_LARGE", `ZIP expands beyond ${limits.maxUncompressedBytes} bytes`));
      break;
    }
    if (uncompressedSize > 1024 * 1024 && compressedSize > 0 && uncompressedSize / compressedSize > 1000) {
      diagnostics.push(diagnostic("ARCHIVE_BOMB", `ZIP entry ${name} has a suspicious compression ratio`, name));
      continue;
    }
    if (localOffset + 30 > bytes.length || u32(localOffset) !== LOCAL_SIGNATURE) {
      diagnostics.push(diagnostic("MALFORMED_ZIP", `ZIP local header for ${name} is malformed`, name));
      continue;
    }
    const localNameLength = u16(localOffset + 26);
    const localExtraLength = u16(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > bytes.length) {
      diagnostics.push(diagnostic("MALFORMED_ZIP", `ZIP data for ${name} extends past the archive`, name));
      continue;
    }
    let data: Uint8Array;
    try {
      if (method === 0) {
        data = bytes.slice(dataStart, dataEnd);
      } else if (method === 8) {
        data = new Uint8Array(inflateRawSync(bytes.subarray(dataStart, dataEnd)));
      } else {
        diagnostics.push(diagnostic("UNSUPPORTED_ZIP_METHOD", `ZIP compression method ${method} is not supported`, name));
        continue;
      }
    } catch {
      diagnostics.push(diagnostic("MALFORMED_ZIP", `ZIP data for ${name} could not be decompressed`, name));
      continue;
    }
    if (data.length !== uncompressedSize) {
      diagnostics.push(diagnostic("MALFORMED_ZIP", `ZIP entry ${name} has an unexpected uncompressed size`, name));
      continue;
    }
    entries.set(name, { name, data, method, compressedSize, uncompressedSize });
  }

  if (entries.size === 0 && diagnostics.length === 0) losses.push(loss("EMPTY_ARCHIVE", "The ZIP archive contains no readable entries"));
  return { entries, diagnostics, losses };
}
