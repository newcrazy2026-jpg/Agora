import { sanitizeProfileForExport, parseSaveTextToCandidate } from '../utils/saveUtils';
import { deduplicateProfileImages } from '../utils/mediaDeduplication';
import { createChunkedJsonChunks } from '../utils/chunkedBlobWriter';
import { compressChunksToBuffers, decompressBlob } from '../utils/compressionUtils';

function toTransferableBuffers(chunks: Uint8Array[]): ArrayBuffer[] {
  const seen = new Set<ArrayBuffer>();
  const buffers: ArrayBuffer[] = [];
  for (const chunk of chunks) {
    if (
      chunk.buffer instanceof ArrayBuffer &&
      chunk.byteOffset === 0 &&
      chunk.byteLength === chunk.buffer.byteLength &&
      !seen.has(chunk.buffer)
    ) {
      seen.add(chunk.buffer);
      buffers.push(chunk.buffer);
    } else {
      const copy = chunk.slice().buffer;
      seen.add(copy);
      buffers.push(copy);
    }
  }
  return buffers;
}

self.onmessage = async (event: MessageEvent) => {
  const { id, type, profile, compress, blob } = event.data || {};

  if (type === 'PING') {
    (self as any).postMessage({ id, success: true, pong: true });
    return;
  }

  if (type === 'IMPORT_SAVE') {
    try {
      if (!blob) {
        throw new Error('Missing save file blob');
      }
      let jsonText: string | null = await decompressBlob(blob);
      let rawCandidate: any = parseSaveTextToCandidate(jsonText);
      jsonText = null;
      // Deduplicate images in-place inside worker before structuredClone transfer back to UI thread
      const { profile: compactCandidate } = deduplicateProfileImages(rawCandidate, { mutateInPlace: true });
      rawCandidate = null;
      try {
        (self as any).postMessage({
          id,
          success: true,
          candidate: compactCandidate,
        });
      } catch (postErr: any) {
        (self as any).postMessage({
          id,
          success: false,
          error: postErr?.message || 'Failed to transfer parsed save from worker',
        });
      }
    } catch (err: any) {
      try {
        (self as any).postMessage({
          id,
          success: false,
          error: err?.message || String(err),
        });
      } catch {}
    }
    return;
  }

  if (type === 'EXPORT_SAVE') {
    try {
      // 1. Sanitize in-place on the already-cloned worker copy (zero redundant cloning)
      const clean = sanitizeProfileForExport(profile, { mutateInPlace: true });

      // 2. Image Asset Pointer Deduplication in-place (skips second full structuredClone)
      const { profile: deduplicated } = deduplicateProfileImages(clean, { mutateInPlace: true });

      // 3. Direct Compact Chunked UTF-8 Encoding (V8 native JSON.stringify + 512KB batches)
      const chunks = createChunkedJsonChunks(deduplicated);
      let uncompressedSize = 0;
      for (const c of chunks) uncompressedSize += c.byteLength;

      let outBuffers: ArrayBuffer[] | null = null;
      let isCompressed = false;
      let finalSize = uncompressedSize;

      // 4. Streaming Native Browser Gzip Compression (no intermediate Blob/arrayBuffer copy)
      if (compress) {
        const compressedBuffers = await compressChunksToBuffers(chunks);
        if (compressedBuffers && compressedBuffers.length > 0) {
          let compressedSize = 0;
          for (const b of compressedBuffers) compressedSize += b.byteLength;
          if (compressedSize < uncompressedSize) {
            outBuffers = compressedBuffers;
            isCompressed = true;
            finalSize = compressedSize;
          }
        }
      }

      if (!outBuffers) {
        outBuffers = toTransferableBuffers(chunks);
      }

      (self as any).postMessage(
        {
          id,
          success: true,
          buffers: outBuffers,
          type: isCompressed ? 'application/gzip' : 'application/json;charset=utf-8',
          isCompressed,
          originalSize: uncompressedSize,
          finalSize,
        },
        outBuffers
      );
    } catch (err: any) {
      try {
        (self as any).postMessage({
          id,
          success: false,
          error: err?.message || String(err),
        });
      } catch {}
    }
  }
};
