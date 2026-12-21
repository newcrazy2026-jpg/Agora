/**
 * Direct Chunked JSON Serialization (Bypassing Intermediate String Limits)
 *
 * Uses native V8 JSON.stringify over batched chunks and flushes UTF-8 bytes
 * in ~512 KB chunks via TextEncoder, minimizing both JS overhead and memory spikes
 * while producing 100% standard, lossless compact JSON.
 */

/**
 * Safely stringifies an object to JSON, handling circular references, BigInts,
 * DOM nodes, and non-serializable properties without ever throwing an exception.
 * Defaults to compact JSON (no indentation) to keep memory footprint minimal.
 */
export function safeJsonStringify(obj: any, indent?: number): string {
  const seen = new WeakSet();
  return JSON.stringify(
    obj,
    (_key, value) => {
      if (typeof value === 'bigint') {
        return value.toString();
      }
      if (typeof value === 'function' || typeof value === 'symbol') {
        return undefined;
      }
      if (typeof value === 'object' && value !== null) {
        if (typeof window !== 'undefined' && (value instanceof HTMLElement || value === window || value === document)) {
          return undefined;
        }
        if (seen.has(value)) {
          return undefined; // Cycle broken safely
        }
        seen.add(value);
      }
      return value;
    },
    indent
  );
}

const FLUSH_THRESHOLD_CHARS = 512 * 1024;
const ARRAY_BATCH_SIZE = 200;

function isSerializableProperty(val: unknown): boolean {
  return val !== undefined && typeof val !== 'function' && typeof val !== 'symbol';
}

function fastStringify(val: any): string {
  try {
    const res = JSON.stringify(val);
    return res === undefined ? 'null' : res;
  } catch {
    return safeJsonStringify(val) || 'null';
  }
}

/**
 * Serializes any ArtistProfile / object into an array of compact UTF-8 Uint8Array chunks.
 */
export function createChunkedJsonChunks(profile: any): Uint8Array[] {
  const encoder = new TextEncoder();
  if (!profile || typeof profile !== 'object') {
    return [encoder.encode(fastStringify(profile ?? null))];
  }

  const validKeys = Object.keys(profile).filter((k) => isSerializableProperty(profile[k]));
  const totalKeys = validKeys.length;

  const chunks: Uint8Array[] = [];
  let strBatch: string[] = [];
  let strBatchLen = 0;

  const flushBatch = () => {
    if (strBatch.length === 0) return;
    chunks.push(encoder.encode(strBatch.join('')));
    strBatch = [];
    strBatchLen = 0;
  };

  const pushStr = (str: string) => {
    if (!str) return;
    strBatch.push(str);
    strBatchLen += str.length;
    if (strBatchLen >= FLUSH_THRESHOLD_CHARS) {
      flushBatch();
    }
  };

  pushStr('{');

  for (let i = 0; i < totalKeys; i++) {
    const key = validKeys[i];
    const isLastKey = i === totalKeys - 1;
    const value = profile[key];
    const suffix = isLastKey ? '' : ',';

    pushStr(`${JSON.stringify(key)}:`);

    if (value === null) {
      pushStr(`null${suffix}`);
    } else if (Array.isArray(value)) {
      const arrLen = value.length;
      if (arrLen === 0) {
        pushStr(`[]${suffix}`);
      } else {
        pushStr('[');
        for (let j = 0; j < arrLen; j += ARRAY_BATCH_SIZE) {
          if (j > 0) pushStr(',');
          const end = Math.min(arrLen, j + ARRAY_BATCH_SIZE);
          const slice = value.slice(j, end);
          try {
            const batchJson = JSON.stringify(slice);
            pushStr(batchJson.slice(1, -1));
          } catch {
            for (let k = 0; k < slice.length; k++) {
              if (k > 0) pushStr(',');
              const item = slice[k];
              if (item === undefined || item === null) {
                pushStr('null');
              } else {
                pushStr(safeJsonStringify(item) || 'null');
              }
            }
          }
        }
        pushStr(`]${suffix}`);
      }
    } else if (typeof value === 'object') {
      if (key === '_mediaMap' || key === '__mediaMap') {
        const mediaKeys = Object.keys(value).filter((mk) => isSerializableProperty(value[mk]));
        pushStr('{');
        for (let m = 0; m < mediaKeys.length; m++) {
          const mk = mediaKeys[m];
          const mSuffix = m === mediaKeys.length - 1 ? '' : ',';
          pushStr(`${JSON.stringify(mk)}:${fastStringify(value[mk])}${mSuffix}`);
        }
        pushStr(`}${suffix}`);
      } else {
        pushStr(`${fastStringify(value)}${suffix}`);
      }
    } else {
      pushStr(`${fastStringify(value)}${suffix}`);
    }
  }

  pushStr('}');
  flushBatch();

  return chunks;
}

/**
 * Creates a standard JSON Blob directly using compact chunked Uint8Array typed arrays.
 */
export function createChunkedJsonBlob(profile: any): Blob {
  const chunks = createChunkedJsonChunks(profile);
  return new Blob(chunks as BlobPart[], { type: 'application/json;charset=utf-8' });
}
