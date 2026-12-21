/**
 * Browser Compression & Decompression Utilities
 *
 * Uses native CompressionStream / DecompressionStream when available, with a
 * built-in pure-JS RFC 1952/1951 gunzip fallback so gzipped save files
 * (.json.gz) import reliably across all desktop and mobile browsers (including
 * older iOS Safari / WebViews).
 */

export function supportsCompression(): boolean {
  return typeof (globalThis as any).CompressionStream !== 'undefined';
}

export function supportsDecompression(): boolean {
  return true;
}

/**
 * Reliably reads a Blob or Slice as an ArrayBuffer across all browsers/WebViews,
 * including iOS Files / iCloud Drive / Android content URIs that can transiently reject once.
 */
async function readBlobOnceAsArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === 'function') {
    try {
      return await blob.arrayBuffer();
    } catch {}
  }
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file bytes'));
      }
    };
    reader.onerror = () => reject(reader.error || new Error('Failed to read file bytes'));
    reader.readAsArrayBuffer(blob);
  });
}

async function readBlobAsArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
  let lastErr: unknown;
  const delays = [0, 150, 450];
  for (let i = 0; i < delays.length; i++) {
    if (delays[i] > 0) {
      await new Promise((r) => setTimeout(r, delays[i]));
    }
    try {
      return await readBlobOnceAsArrayBuffer(blob);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}

/**
 * Helper to reliably read a Blob as UTF-8 plain text across all browser environments.
 */
async function readBlobAsText(blob: Blob): Promise<string> {
  if (typeof blob.text === 'function') {
    try {
      return await blob.text();
    } catch {}
  }
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string) || '');
    reader.onerror = () => reject(reader.error || new Error('Failed to read file contents'));
    reader.readAsText(blob);
  });
}

function decodeTextBytes(bytes: Uint8Array): string {
  if (bytes.length >= 2) {
    // UTF-16LE BOM (0xFF 0xFE)
    if (bytes[0] === 0xff && bytes[1] === 0xfe) {
      const payload = bytes.subarray(2);
      if (typeof TextDecoder !== 'undefined') {
        try {
          return new TextDecoder('utf-16le').decode(payload);
        } catch {}
      }
      let out = '';
      for (let i = 0; i + 1 < payload.length; i += 2) {
        out += String.fromCharCode(payload[i] | (payload[i + 1] << 8));
      }
      return out;
    }
    // UTF-16BE BOM (0xFE 0xFF)
    if (bytes[0] === 0xfe && bytes[1] === 0xff) {
      const payload = bytes.subarray(2);
      if (typeof TextDecoder !== 'undefined') {
        try {
          return new TextDecoder('utf-16be').decode(payload);
        } catch {}
      }
      let out = '';
      for (let i = 0; i + 1 < payload.length; i += 2) {
        out += String.fromCharCode((payload[i] << 8) | payload[i + 1]);
      }
      return out;
    }
  }

  // Generalized heuristic for BOM-less UTF-16LE / UTF-16BE JSON
  if (bytes.length >= 8) {
    const sampleLen = Math.min(32, bytes.length - (bytes.length % 2));
    let evenZero = 0;
    let oddZero = 0;
    for (let i = 0; i < sampleLen; i += 2) {
      if (bytes[i] === 0) evenZero++;
      if (bytes[i + 1] === 0) oddZero++;
    }
    const pairs = sampleLen / 2;
    if (pairs >= 4 && oddZero >= Math.ceil(pairs * 0.75) && evenZero === 0) {
      if (typeof TextDecoder !== 'undefined') {
        try {
          return new TextDecoder('utf-16le').decode(bytes);
        } catch {}
      }
      let out = '';
      for (let i = 0; i + 1 < bytes.length; i += 2) {
        out += String.fromCharCode(bytes[i] | (bytes[i + 1] << 8));
      }
      return out;
    } else if (pairs >= 4 && evenZero >= Math.ceil(pairs * 0.75) && oddZero === 0) {
      if (typeof TextDecoder !== 'undefined') {
        try {
          return new TextDecoder('utf-16be').decode(bytes);
        } catch {}
      }
      let out = '';
      for (let i = 0; i + 1 < bytes.length; i += 2) {
        out += String.fromCharCode((bytes[i] << 8) | bytes[i + 1]);
      }
      return out;
    }
  }

  if (typeof TextDecoder !== 'undefined') {
    try {
      return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    } catch {}
  }
  let out = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    out += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return out;
}

function findGzipOffset(bytes: Uint8Array): number {
  if (bytes.length < 10) return -1;
  if (bytes[0] === 0x1f && bytes[1] === 0x8b && bytes[2] === 0x08) return 0;
  const maxScan = Math.min(bytes.length - 10, 512);
  for (let i = 1; i <= maxScan; i++) {
    if (bytes[i] === 0x1f && bytes[i + 1] === 0x8b && bytes[i + 2] === 0x08) {
      return i;
    }
  }
  return -1;
}

function isGzipBytes(bytes: Uint8Array): boolean {
  return findGzipOffset(bytes) !== -1;
}

function findZipOffset(bytes: Uint8Array): number {
  if (bytes.length < 30) return -1;
  const maxScan = Math.min(bytes.length - 30, 256);
  for (let i = 0; i <= maxScan; i++) {
    if (bytes[i] === 0x50 && bytes[i + 1] === 0x4b && bytes[i + 2] === 0x03 && bytes[i + 3] === 0x04) {
      return i;
    }
  }
  return -1;
}

function isZipBytes(bytes: Uint8Array): boolean {
  return findZipOffset(bytes) !== -1;
}

function isZlibBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 6) return false;
  const cmf = bytes[0];
  const flg = bytes[1];
  if ((cmf & 0x0f) !== 8 || (cmf >> 4) > 7) return false;
  return (((cmf << 8) | flg) % 31) === 0;
}

function isTarBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 512) return false;
  // POSIX ustar magic "ustar" at offset 257
  return (
    bytes[257] === 0x75 &&
    bytes[258] === 0x73 &&
    bytes[259] === 0x74 &&
    bytes[260] === 0x61 &&
    bytes[261] === 0x72
  );
}

/**
 * Checks if a Blob or File starts with gzip magic bytes.
 */
export async function isGzipBlob(blob: Blob): Promise<boolean> {
  if (!blob || blob.size < 10) return false;

  try {
    const head = await readBlobAsArrayBuffer(blob.slice(0, 64));
    return isGzipBytes(new Uint8Array(head));
  } catch {
    if ((blob as any).name && typeof (blob as any).name === 'string') {
      const lowerName = (blob as any).name.toLowerCase();
      if (lowerName.endsWith('.gz') || lowerName.endsWith('.gzip')) {
        return true;
      }
    }
    return false;
  }
}

/**
 * Streams Uint8Array chunks directly through CompressionStream('gzip') and returns
 * transferable ArrayBuffers without creating intermediate Blob/Response wrappers.
 */
export async function compressChunksToBuffers(
  chunks: Uint8Array[],
  options?: { releaseInput?: boolean }
): Promise<ArrayBuffer[] | null> {
  const CS = (globalThis as any).CompressionStream;
  if (!CS || typeof CS !== 'function' || typeof ReadableStream === 'undefined') {
    return null;
  }

  let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  try {
    let idx = 0;
    const releaseInput = Boolean(options?.releaseInput);
    const sourceStream = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (idx < chunks.length) {
          const chunk = chunks[idx];
          if (releaseInput) {
            (chunks as any)[idx] = null;
          }
          idx++;
          if (chunk && chunk.byteLength > 0) {
            controller.enqueue(chunk);
          }
        } else {
          controller.close();
        }
      },
    });
    const compressedStream = sourceStream.pipeThrough(new CS('gzip')) as ReadableStream<Uint8Array>;
    reader = compressedStream.getReader();
    const outBuffers: ArrayBuffer[] = [];

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value && value.byteLength > 0) {
        if (
          value.buffer instanceof ArrayBuffer &&
          value.byteOffset === 0 &&
          value.byteLength === value.buffer.byteLength
        ) {
          outBuffers.push(value.buffer);
        } else {
          outBuffers.push(value.slice().buffer);
        }
      }
    }

    return outBuffers;
  } catch (err) {
    console.warn("Streaming gzip compression failed:", err);
    return null;
  } finally {
    if (reader) {
      try {
        reader.releaseLock();
      } catch {}
    }
  }
}

/**
 * Compresses a Blob using the native browser CompressionStream('gzip') API.
 */
export async function compressBlob(blob: Blob): Promise<Blob> {
  const CS = (globalThis as any).CompressionStream;
  if (!CS || typeof CS !== 'function') {
    return blob;
  }

  try {
    const stream = blob.stream().pipeThrough(new CS('gzip'));
    const response = new Response(stream);
    const compressedBlob = await response.blob();
    return compressedBlob;
  } catch (err) {
    console.warn("CompressionStream failed, returning uncompressed blob:", err);
    return blob;
  }
}

// ============================================================================
// Pure-JS RFC 1952 (GZIP) + RFC 1950 (ZLIB) + RFC 1951 (DEFLATE) + ZIP decoder
// ============================================================================

const CL_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
const LEN_BASE = [
  3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31,
  35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258
];
const LEN_EXTRA = [
  0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2,
  3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0
];
const DIST_BASE = [
  1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193,
  257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577
];
const DIST_EXTRA = [
  0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6,
  7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13
];

interface HuffmanTable {
  counts: Int32Array;
  symbols: Int32Array;
}

function buildHuffmanTable(lengths: Uint8Array, numSyms: number): HuffmanTable {
  const counts = new Int32Array(16);
  const offsets = new Int32Array(16);
  const symbols = new Int32Array(numSyms);

  for (let i = 0; i < numSyms; i++) {
    const len = lengths[i];
    if (len > 0 && len <= 15) counts[len]++;
  }

  let total = 0;
  for (let len = 1; len <= 15; len++) {
    offsets[len] = total;
    total += counts[len];
  }

  for (let sym = 0; sym < numSyms; sym++) {
    const len = lengths[sym];
    if (len > 0 && len <= 15) {
      symbols[offsets[len]++] = sym;
    }
  }

  return { counts, symbols };
}

const FIXED_LIT_LENGTHS = (() => {
  const arr = new Uint8Array(288);
  for (let i = 0; i <= 143; i++) arr[i] = 8;
  for (let i = 144; i <= 255; i++) arr[i] = 9;
  for (let i = 256; i <= 279; i++) arr[i] = 7;
  for (let i = 280; i <= 287; i++) arr[i] = 8;
  return arr;
})();
const FIXED_DIST_LENGTHS = new Uint8Array(32).fill(5);
const FIXED_LIT_TABLE = buildHuffmanTable(FIXED_LIT_LENGTHS, 288);
const FIXED_DIST_TABLE = buildHuffmanTable(FIXED_DIST_LENGTHS, 32);

/**
 * Inflates a raw RFC 1951 DEFLATE stream starting at `startPos`.
 * Returns both the decompressed bytes and the exact byte offset where the deflate stream ended.
 * If the tail of the stream is truncated after inflating substantial data (`outLen >= 64`),
 * salvages the decoded prefix so truncated save files can still be repaired.
 */
function inflateRawBytesWithOffset(
  input: Uint8Array,
  startPos: number = 0,
  expectedOutLen?: number
): { bytes: Uint8Array; endPos: number; truncated?: boolean } {
  let pos = startPos;
  const MAX_INFLATE_BYTES = 256 * 1024 * 1024;
  const maxSafePrealloc = 128 * 1024 * 1024;
  const initialSize =
    expectedOutLen && expectedOutLen > 0 && expectedOutLen <= maxSafePrealloc
      ? expectedOutLen
      : Math.max(4096, Math.min(32 * 1024 * 1024, (input.length - startPos) * 4));
  let out = new Uint8Array(initialSize);
  let outLen = 0;

  const ensureCapacity = (extra: number) => {
    const needed = outLen + extra;
    if (needed > MAX_INFLATE_BYTES) {
      throw new Error('Decompressed save exceeds maximum safe size limit');
    }
    if (needed <= out.length) return;
    let newSize = out.length;
    while (newSize < needed) {
      // Grow by doubling up to 16MB steps to avoid massive contiguous OOM spikes on big saves
      const step = newSize < 16 * 1024 * 1024 ? newSize : 16 * 1024 * 1024;
      newSize = Math.min(MAX_INFLATE_BYTES, newSize + step);
      if (newSize <= out.length) break;
    }
    if (newSize < needed) {
      throw new Error('Decompressed save exceeds maximum safe size limit');
    }
    const next = new Uint8Array(newSize);
    next.set(out.subarray(0, outLen));
    out = next;
  };

  let bitBuf = 0;
  let bitCount = 0;

  const readBits = (n: number): number => {
    while (bitCount < n) {
      if (pos >= input.length) throw new Error('Unexpected end of compressed stream');
      bitBuf |= input[pos++] << bitCount;
      bitCount += 8;
    }
    const val = bitBuf & ((1 << n) - 1);
    bitBuf >>>= n;
    bitCount -= n;
    return val;
  };

  const alignByte = () => {
    const discard = bitCount & 7;
    if (discard > 0) {
      bitBuf >>>= discard;
      bitCount -= discard;
    }
    while (bitCount >= 8) {
      pos--;
      bitCount -= 8;
    }
    bitBuf = 0;
    bitCount = 0;
  };

  const decodeSymbol = (table: HuffmanTable): number => {
    let code = 0;
    let first = 0;
    let index = 0;
    for (let len = 1; len <= 15; len++) {
      code |= readBits(1);
      const count = table.counts[len];
      if (code - count < first) {
        return table.symbols[index + (code - first)];
      }
      index += count;
      first += count;
      first <<= 1;
      code <<= 1;
    }
    throw new Error('Invalid Huffman code in compressed stream');
  };

  try {
    let bfinal = 0;
    while (!bfinal) {
      bfinal = readBits(1);
      const btype = readBits(2);

      if (btype === 0) {
        alignByte();
        if (pos + 4 > input.length) throw new Error('Truncated stored block');
        const len = input[pos] | (input[pos + 1] << 8);
        const nlen = input[pos + 2] | (input[pos + 3] << 8);
        pos += 4;
        if ((len ^ 0xffff) !== nlen) throw new Error('Corrupt stored block length');
        const available = Math.min(len, input.length - pos);
        if (available > 0) {
          ensureCapacity(available);
          out.set(input.subarray(pos, pos + available), outLen);
          outLen += available;
          pos += available;
        }
        if (available < len) throw new Error('Truncated stored block payload');
      } else if (btype === 1 || btype === 2) {
        let litTable: HuffmanTable;
        let distTable: HuffmanTable;

        if (btype === 1) {
          litTable = FIXED_LIT_TABLE;
          distTable = FIXED_DIST_TABLE;
        } else {
          const hlit = readBits(5) + 257;
          const hdist = readBits(5) + 1;
          const hclen = readBits(4) + 4;
          const clLengths = new Uint8Array(19);
          for (let i = 0; i < hclen; i++) {
            clLengths[CL_ORDER[i]] = readBits(3);
          }
          const clTable = buildHuffmanTable(clLengths, 19);

          const totalLengths = hlit + hdist;
          const lengths = new Uint8Array(totalLengths);
          let idx = 0;
          while (idx < totalLengths) {
            const sym = decodeSymbol(clTable);
            if (sym < 16) {
              lengths[idx++] = sym;
            } else if (sym === 16) {
              if (idx === 0) throw new Error('Invalid repeat code in compressed header');
              const rep = 3 + readBits(2);
              const val = lengths[idx - 1];
              for (let r = 0; r < rep && idx < totalLengths; r++) lengths[idx++] = val;
            } else if (sym === 17) {
              const rep = 3 + readBits(3);
              for (let r = 0; r < rep && idx < totalLengths; r++) lengths[idx++] = 0;
            } else if (sym === 18) {
              const rep = 11 + readBits(7);
              for (let r = 0; r < rep && idx < totalLengths; r++) lengths[idx++] = 0;
            }
          }

          litTable = buildHuffmanTable(lengths.subarray(0, hlit), hlit);
          distTable = buildHuffmanTable(lengths.subarray(hlit, totalLengths), hdist);
        }

        while (true) {
          const sym = decodeSymbol(litTable);
          if (sym < 256) {
            ensureCapacity(1);
            out[outLen++] = sym;
          } else if (sym === 256) {
            break;
          } else {
            const lenIdx = sym - 257;
            if (lenIdx < 0 || lenIdx >= LEN_BASE.length) {
              throw new Error('Invalid length symbol in compressed stream');
            }
            const length = LEN_BASE[lenIdx] + readBits(LEN_EXTRA[lenIdx]);
            const distSym = decodeSymbol(distTable);
            if (distSym < 0 || distSym >= DIST_BASE.length) {
              throw new Error('Invalid distance symbol in compressed stream');
            }
            const distance = DIST_BASE[distSym] + readBits(DIST_EXTRA[distSym]);
            if (distance <= 0 || distance > outLen) {
              throw new Error('Invalid back-reference distance in compressed stream');
            }
            ensureCapacity(length);
            for (let i = 0; i < length; i++) {
              out[outLen] = out[outLen - distance];
              outLen++;
            }
          }
        }
      } else {
        throw new Error('Invalid deflate block type in compressed stream');
      }
    }

    alignByte();
    return { bytes: out.subarray(0, outLen), endPos: pos, truncated: false };
  } catch (err) {
    if (outLen >= 64) {
      console.warn('Salvaging partially inflated stream bytes:', outLen, err);
      return { bytes: out.subarray(0, outLen), endPos: pos, truncated: true };
    }
    throw err;
  }
}

export function gunzipBytes(input: Uint8Array): Uint8Array {
  let pos = findGzipOffset(input);
  if (pos < 0) pos = 0;
  const chunks: Uint8Array[] = [];
  let totalOut = 0;

  while (pos + 10 <= input.length && input[pos] === 0x1f && input[pos + 1] === 0x8b) {
    if (input[pos + 2] !== 8) {
      if (totalOut > 0) break;
      throw new Error('Unsupported gzip compression method');
    }
    const flg = input[pos + 3];
    pos += 10;

    try {
      if (flg & 4) {
        if (pos + 2 > input.length) throw new Error('Truncated gzip header (FEXTRA)');
        const xlen = input[pos] | (input[pos + 1] << 8);
        pos += 2 + xlen;
      }
      if (flg & 8) {
        while (pos < input.length && input[pos] !== 0) pos++;
        pos++;
      }
      if (flg & 16) {
        while (pos < input.length && input[pos] !== 0) pos++;
        pos++;
      }
      if (flg & 2) {
        pos += 2;
      }
      if (pos > input.length) throw new Error('Truncated gzip header');

      // Use gzip ISIZE trailer (last 4 bytes) as pre-allocation hint for single-member saves
      let expectedSize: number | undefined;
      if (input.length >= pos + 8) {
        const isize =
          (input[input.length - 4] |
            (input[input.length - 3] << 8) |
            (input[input.length - 2] << 16) |
            (input[input.length - 1] << 24)) >>>
          0;
        if (isize >= input.length - pos && isize <= 128 * 1024 * 1024) {
          expectedSize = isize;
        }
      }

      const { bytes, endPos, truncated } = inflateRawBytesWithOffset(input, pos, expectedSize);
      chunks.push(bytes);
      totalOut += bytes.length;
      pos = endPos;

      if (truncated) break;

      // Consume 8-byte gzip trailer (CRC32 + ISIZE) if present before checking for concatenated member
      if (pos + 8 <= input.length) {
        pos += 8;
      } else {
        break;
      }
    } catch (memberErr) {
      if (totalOut > 0) {
        console.warn('Stopped gunzip after reading valid gzip member:', memberErr);
        break;
      }
      throw memberErr;
    }
  }

  if (chunks.length === 0) {
    throw new Error('Invalid gzip save file');
  }
  if (chunks.length === 1) return chunks[0];
  const combined = new Uint8Array(totalOut);
  let offset = 0;
  for (const c of chunks) {
    combined.set(c, offset);
    offset += c.length;
  }
  return combined;
}

function unzlibBytes(input: Uint8Array): Uint8Array {
  if (!isZlibBytes(input)) {
    throw new Error('Invalid zlib header');
  }
  let pos = 2;
  if (input[1] & 0x20) {
    pos += 4;
  }
  if (pos >= input.length) {
    throw new Error('Truncated zlib stream');
  }
  return inflateRawBytesWithOffset(input, pos).bytes;
}

function findNextZipLocalHeader(input: Uint8Array, fromPos: number): number {
  for (let i = Math.max(0, fromPos); i + 30 <= input.length; i++) {
    if (input[i] === 0x50 && input[i + 1] === 0x4b) {
      if (input[i + 2] === 0x03 && input[i + 3] === 0x04) {
        return i;
      }
      // Stop once we hit the ZIP Central Directory if we already passed local headers
      if (input[i + 2] === 0x01 && input[i + 3] === 0x02) {
        return -1;
      }
    }
  }
  return -1;
}

function extractSaveFromZip(input: Uint8Array): Uint8Array {
  let pos = findZipOffset(input);
  if (pos < 0) pos = 0;
  const candidates: { name: string; data: Uint8Array }[] = [];

  while (pos >= 0 && pos + 30 <= input.length) {
    // Re-sync to the next Local File Header signature PK\x03\x04 if misaligned (e.g. data descriptors / __MACOSX)
    if (
      input[pos] !== 0x50 ||
      input[pos + 1] !== 0x4b ||
      input[pos + 2] !== 0x03 ||
      input[pos + 3] !== 0x04
    ) {
      pos = findNextZipLocalHeader(input, pos + 1);
      if (pos === -1) break;
    }

    const flags = input[pos + 6] | (input[pos + 7] << 8);
    const method = input[pos + 8] | (input[pos + 9] << 8);
    const compSize =
      (input[pos + 18] |
        (input[pos + 19] << 8) |
        (input[pos + 20] << 16) |
        (input[pos + 21] << 24)) >>> 0;
    const uncompSize =
      (input[pos + 22] |
        (input[pos + 23] << 8) |
        (input[pos + 24] << 16) |
        (input[pos + 25] << 24)) >>> 0;
    const nameLen = input[pos + 26] | (input[pos + 27] << 8);
    const extraLen = input[pos + 28] | (input[pos + 29] << 8);
    const dataStart = pos + 30 + nameLen + extraLen;
    if (dataStart > input.length) break;

    const name = decodeTextBytes(input.subarray(pos + 30, pos + 30 + nameLen));
    const isDir = name.endsWith('/');
    const hasDataDescriptor = Boolean(flags & 0x08);
    const isAppleDouble = name.startsWith('__MACOSX/') || name.split('/').pop()?.startsWith('._');

    if (isDir) {
      const next = dataStart + (hasDataDescriptor ? 0 : compSize);
      pos = next > pos ? next : findNextZipLocalHeader(input, dataStart);
      continue;
    }

    let extracted: Uint8Array | null = null;
    let nextPos = dataStart;

    try {
      if (method === 0) {
        if (hasDataDescriptor && compSize === 0) {
          const nextHeader = findNextZipLocalHeader(input, dataStart);
          const end = nextHeader !== -1 ? nextHeader : input.length;
          extracted = input.subarray(dataStart, end);
          nextPos = end;
        } else {
          const end = Math.min(input.length, dataStart + compSize);
          extracted = input.subarray(dataStart, end);
          nextPos = end;
        }
      } else if (method === 8) {
        if (!hasDataDescriptor && compSize > 0 && dataStart + compSize <= input.length) {
          extracted = inflateRawBytesWithOffset(
            input.subarray(dataStart, dataStart + compSize),
            0,
            uncompSize || undefined
          ).bytes;
          nextPos = dataStart + compSize;
        } else {
          const res = inflateRawBytesWithOffset(input, dataStart, uncompSize || undefined);
          extracted = res.bytes;
          nextPos = res.endPos;
          if (hasDataDescriptor && nextPos + 12 <= input.length) {
            if (
              input[nextPos] === 0x50 &&
              input[nextPos + 1] === 0x4b &&
              input[nextPos + 2] === 0x07 &&
              input[nextPos + 3] === 0x08
            ) {
              nextPos += 16;
            } else {
              nextPos += 12;
            }
          }
        }
      } else if (compSize > 0) {
        nextPos = dataStart + compSize;
      }
    } catch (zipEntryErr) {
      console.warn('Skipping unreadable ZIP entry:', name, zipEntryErr);
      if (compSize > 0 && dataStart + compSize <= input.length) {
        nextPos = dataStart + compSize;
      } else {
        nextPos = findNextZipLocalHeader(input, dataStart);
        if (nextPos === -1) break;
      }
    }

    if (extracted && extracted.length > 0 && !isAppleDouble) {
      candidates.push({ name, data: extracted });
    }

    if (nextPos <= pos) {
      nextPos = findNextZipLocalHeader(input, pos + 4);
      if (nextPos === -1) break;
    }
    pos = nextPos;
  }

  if (candidates.length === 0) {
    throw new Error('No readable save file found inside ZIP archive');
  }

  // Prefer .json / .json.gz / .gz save files, falling back to largest entry
  const saveCandidate =
    candidates.find((c) => /\.(json|json\.gz|gz|save|txt)$/i.test(c.name) && !/\.DS_Store$/i.test(c.name)) ||
    candidates.reduce((a, b) => (b.data.length > a.data.length ? b : a));

  return saveCandidate.data;
}

function extractSaveFromTar(input: Uint8Array): Uint8Array | null {
  let pos = 0;
  const candidates: { name: string; data: Uint8Array }[] = [];

  while (pos + 512 <= input.length) {
    // Check for empty 512-byte EOF block
    let allZero = true;
    for (let i = 0; i < 512; i++) {
      if (input[pos + i] !== 0) {
        allZero = false;
        break;
      }
    }
    if (allZero) break;

    let nameEnd = pos;
    while (nameEnd < pos + 100 && input[nameEnd] !== 0) nameEnd++;
    const name = decodeTextBytes(input.subarray(pos, nameEnd)).trim();

    let sizeStr = '';
    for (let i = 124; i < 136; i++) {
      if (input[pos + i] >= 0x30 && input[pos + i] <= 0x37) {
        sizeStr += String.fromCharCode(input[pos + i]);
      }
    }
    const fileSize = sizeStr ? parseInt(sizeStr, 8) : 0;
    const typeFlag = input[pos + 156];
    const dataStart = pos + 512;
    const paddedSize = Math.ceil(fileSize / 512) * 512;

    if (
      (typeFlag === 0 || typeFlag === 0x30) &&
      fileSize > 0 &&
      dataStart + fileSize <= input.length &&
      !name.startsWith('._') &&
      !name.includes('__MACOSX')
    ) {
      candidates.push({ name, data: input.subarray(dataStart, dataStart + fileSize) });
    }

    pos = dataStart + paddedSize;
  }

  if (candidates.length === 0) return null;
  const preferred =
    candidates.find((c) => /\.(json|json\.gz|gz|save|txt)$/i.test(c.name)) ||
    candidates.reduce((a, b) => (b.data.length > a.data.length ? b : a));
  return preferred.data;
}

function tryDecodeBase64ToBytes(rawStr: string): Uint8Array | null {
  let b64 = rawStr.trim();
  if (b64.startsWith('data:')) {
    const commaIdx = b64.indexOf(',');
    if (commaIdx !== -1 && b64.slice(0, commaIdx).includes(';base64')) {
      b64 = b64.slice(commaIdx + 1).trim();
    } else {
      return null;
    }
  } else if (!/^(H4sI|eyJ|W3s)/i.test(b64) || b64.includes('{') || b64.includes('"')) {
    return null;
  }

  const normalized = b64.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (normalized.length < 8) return null;

  try {
    const bin = atob(normalized);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function readDecompressionStreamWithActivityTimeout(
  stream: ReadableStream<Uint8Array>,
  inactivityTimeoutMs = 45000
): Promise<Uint8Array[]> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let timer: ReturnType<typeof setTimeout> | null = null;

  const readNext = (): Promise<ReadableStreamReadResult<Uint8Array>> =>
    new Promise((resolve, reject) => {
      if (timer !== null) clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          reader.cancel().catch(() => {});
        } catch {}
        reject(new Error('DecompressionStream timeout'));
      }, inactivityTimeoutMs);
      reader.read().then(
        (res) => {
          if (timer !== null) {
            clearTimeout(timer);
            timer = null;
          }
          resolve(res);
        },
        (err) => {
          if (timer !== null) {
            clearTimeout(timer);
            timer = null;
          }
          reject(err);
        }
      );
    });

  try {
    while (true) {
      const { done, value } = await readNext();
      if (done) break;
      if (value && value.byteLength > 0) {
        chunks.push(value);
      }
    }
    return chunks;
  } finally {
    if (timer !== null) clearTimeout(timer);
    try {
      reader.releaseLock();
    } catch {}
  }
}

function concatUint8Arrays(chunks: Uint8Array[]): Uint8Array {
  if (chunks.length === 0) return new Uint8Array(0);
  if (chunks.length === 1) return chunks[0];
  let total = 0;
  for (let i = 0; i < chunks.length; i++) total += chunks[i].byteLength;
  const combined = new Uint8Array(total);
  let offset = 0;
  for (let i = 0; i < chunks.length; i++) {
    combined.set(chunks[i], offset);
    offset += chunks[i].byteLength;
  }
  return combined;
}

function isPlainUtf8Candidate(firstChunk: Uint8Array): boolean {
  if (firstChunk.length < 4) return false;
  if (isZipBytes(firstChunk) || isGzipBytes(firstChunk) || isZlibBytes(firstChunk) || isTarBytes(firstChunk)) {
    return false;
  }
  if (
    (firstChunk[0] === 0xff && firstChunk[1] === 0xfe) ||
    (firstChunk[0] === 0xfe && firstChunk[1] === 0xff)
  ) {
    return false;
  }
  return true;
}

export async function gunzipBytesWithNativeFallback(bytes: Uint8Array): Promise<Uint8Array> {
  const offset = findGzipOffset(bytes);
  const sliced = offset > 0 ? bytes.subarray(offset) : bytes;

  const DS = (globalThis as any).DecompressionStream;
  if (DS && typeof DS === 'function') {
    try {
      const exactBuffer =
        sliced.buffer instanceof ArrayBuffer &&
        sliced.byteOffset === 0 &&
        sliced.byteLength === sliced.buffer.byteLength
          ? sliced.buffer
          : sliced.slice().buffer;
      const stream = new Blob([exactBuffer]).stream().pipeThrough(new DS('gzip')) as ReadableStream<Uint8Array>;
      const chunks = await readDecompressionStreamWithActivityTimeout(stream, 45000);
      if (chunks.length > 0) {
        return concatUint8Arrays(chunks);
      }
    } catch (nativeErr) {
      console.warn('DecompressionStream failed, falling back to pure-JS gunzip:', nativeErr);
    }
  }
  return gunzipBytes(sliced);
}

async function unwrapCompressedBytes(initialBytes: Uint8Array): Promise<Uint8Array> {
  let bytes = initialBytes;
  for (let pass = 0; pass < 6; pass++) {
    if (isZipBytes(bytes)) {
      bytes = extractSaveFromZip(bytes);
      continue;
    }
    if (isGzipBytes(bytes)) {
      try {
        bytes = await gunzipBytesWithNativeFallback(bytes);
      } catch {
        bytes = gunzipBytes(bytes);
      }
      continue;
    }
    if (isZlibBytes(bytes)) {
      bytes = unzlibBytes(bytes);
      continue;
    }
    if (isTarBytes(bytes)) {
      const tarInner = extractSaveFromTar(bytes);
      if (tarInner && tarInner.length > 0) {
        bytes = tarInner;
        continue;
      }
    }
    break;
  }
  return bytes;
}

/**
 * Decompresses a Blob (supporting gzip including multi-pass, zlib, raw deflate, ZIP/TAR archives,
 * UTF-16LE/BE BOMs, and base64/data-URL wrappers) or reads as UTF-8 text.
 */
export async function decompressBlob(blob: Blob): Promise<string> {
  try {
    if (!blob || blob.size === 0) {
      throw new Error('Save file is empty (0 bytes).');
    }

    // Fast streaming path for plain UTF-8 .json.gz saves: avoids holding duplicate full ArrayBuffers in RAM
    const DS = (globalThis as any).DecompressionStream;
    if (DS && typeof DS === 'function' && typeof blob.stream === 'function') {
      try {
        const headBuf = await readBlobAsArrayBuffer(blob.slice(0, 16));
        const headBytes = new Uint8Array(headBuf);
        if (headBytes.length >= 3 && headBytes[0] === 0x1f && headBytes[1] === 0x8b && headBytes[2] === 0x08) {
          const stream = blob.stream().pipeThrough(new DS('gzip')) as ReadableStream<Uint8Array>;
          const chunks = await readDecompressionStreamWithActivityTimeout(stream, 45000);
          if (chunks.length > 0 && isPlainUtf8Candidate(chunks[0]) && typeof TextDecoder !== 'undefined') {
            const decoder = new TextDecoder('utf-8', { fatal: false });
            const parts: string[] = [];
            for (let i = 0; i < chunks.length; i++) {
              parts.push(decoder.decode(chunks[i], { stream: true }));
              // Release typed-array references as we decode so GC can reclaim compressed output chunks
              (chunks as any)[i] = null;
            }
            const tail = decoder.decode();
            if (tail) parts.push(tail);
            let text = parts.join('');
            const trimmed = text.trim();
            if (
              trimmed.startsWith('data:') ||
              trimmed.startsWith('H4sI') ||
              trimmed.startsWith('eyJ') ||
              trimmed.startsWith('W3s')
            ) {
              const decodedBytes = tryDecodeBase64ToBytes(trimmed);
              if (decodedBytes && decodedBytes.length > 0) {
                const unwrapped = await unwrapCompressedBytes(decodedBytes);
                text = decodeTextBytes(unwrapped);
              }
            }
            return text;
          }
          if (chunks.length > 0) {
            let bytes = concatUint8Arrays(chunks);
            bytes = await unwrapCompressedBytes(bytes);
            let text = decodeTextBytes(bytes);
            const trimmed = text.trim();
            if (
              trimmed.startsWith('data:') ||
              trimmed.startsWith('H4sI') ||
              trimmed.startsWith('eyJ') ||
              trimmed.startsWith('W3s')
            ) {
              const decodedBytes = tryDecodeBase64ToBytes(trimmed);
              if (decodedBytes && decodedBytes.length > 0) {
                const unwrapped = await unwrapCompressedBytes(decodedBytes);
                text = decodeTextBytes(unwrapped);
              }
            }
            return text;
          }
        }
      } catch (streamFastErr) {
        console.warn('Streaming gzip path fell back to buffered decompression:', streamFastErr);
      }
    }

    // Fast path for huge uncompressed plain JSON files: read directly as text when header looks like JSON/whitespace
    try {
      const headBuf = await readBlobAsArrayBuffer(blob.slice(0, 64));
      const headBytes = new Uint8Array(headBuf);
      if (
        !isGzipBytes(headBytes) &&
        !isZipBytes(headBytes) &&
        !isZlibBytes(headBytes) &&
        !isTarBytes(headBytes) &&
        isPlainUtf8Candidate(headBytes)
      ) {
        // Check if first non-whitespace byte is '{' or '['
        let firstChar = 0;
        for (let i = 0; i < headBytes.length; i++) {
          const b = headBytes[i];
          if (b === 0xef && i + 2 < headBytes.length && headBytes[i + 1] === 0xbb && headBytes[i + 2] === 0xbf) {
            i += 2;
            continue;
          }
          if (b !== 32 && b !== 9 && b !== 10 && b !== 13) {
            firstChar = b;
            break;
          }
        }
        if (firstChar === 0x7b || firstChar === 0x5b) {
          return await readBlobAsText(blob);
        }
      }
    } catch {}

    const rawBuffer = await readBlobAsArrayBuffer(blob);
    let bytes = new Uint8Array(rawBuffer);

    if (bytes.length === 0) {
      throw new Error('Save file is empty (0 bytes).');
    }

    const originalLen = bytes.length;
    bytes = await unwrapCompressedBytes(bytes);
    let text = decodeTextBytes(bytes);

    // Fallback for headerless raw-deflate streams if not valid JSON or base64 yet
    const probeTrimmed = text.trim();
    if (
      bytes.length === originalLen &&
      !probeTrimmed.startsWith('{') &&
      !probeTrimmed.startsWith('[') &&
      !probeTrimmed.startsWith('data:') &&
      !probeTrimmed.startsWith('H4sI') &&
      !probeTrimmed.startsWith('eyJ') &&
      !probeTrimmed.startsWith('W3s')
    ) {
      try {
        const inflated = inflateRawBytesWithOffset(bytes, 0).bytes;
        if (inflated.length > 16) {
          const unwrappedInflated = await unwrapCompressedBytes(inflated);
          const candidateText = decodeTextBytes(unwrappedInflated);
          if (candidateText.includes('{') || candidateText.includes('[')) {
            text = candidateText;
          }
        }
      } catch {}
    }

    // Handle base64 / data URL wrapped save files (including base64-wrapped .gz starting with H4sI)
    const trimmed = text.trim();
    if (
      trimmed.startsWith('data:') ||
      trimmed.startsWith('H4sI') ||
      trimmed.startsWith('eyJ') ||
      trimmed.startsWith('W3s')
    ) {
      const decodedBytes = tryDecodeBase64ToBytes(trimmed);
      if (decodedBytes && decodedBytes.length > 0) {
        const unwrapped = await unwrapCompressedBytes(decodedBytes);
        text = decodeTextBytes(unwrapped);
      }
    }

    return text;
  } catch (err) {
    // Fallback: try reading directly as text if it contains plain JSON even with a .gz extension
    try {
      const fallbackText = await readBlobAsText(blob);
      const trimmed = fallbackText.trim();
      if (trimmed && (trimmed.includes('{') || trimmed.includes('[') || trimmed.startsWith('eyJ') || trimmed.startsWith('data:'))) {
        return fallbackText;
      }
    } catch {}
    console.warn("Save decompression failed:", err);
    throw new Error(err instanceof Error ? err.message : 'Could not decompress save file.');
  }
}
